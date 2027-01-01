import { MongoClient, ObjectId } from "mongodb";

const DB_NAME = "adventurers_club";
const TOKEN_LIFETIME = 8 * 60 * 60; // 8 hours

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  const allowedOrigin = env.FRONTEND_ORIGIN;

  return {
    "Access-Control-Allow-Origin":
      origin === allowedOrigin ? origin : allowedOrigin,
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Credentials": "true",
    "Content-Type": "application/json",
    Vary: "Origin",
  };
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), { status, headers });
}

function base64UrlEncode(value) {
  const bytes =
    typeof value === "string"
      ? new TextEncoder().encode(value)
      : new Uint8Array(value);

  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function base64UrlDecode(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}

async function createToken(email, secret) {
  const now = Math.floor(Date.now() / 1000);

  const header = { alg: "HS256", typ: "JWT" };
  const payload = {
    sub: email,
    iat: now,
    exp: now + TOKEN_LIFETIME,
  };

  const unsignedToken =
    `${base64UrlEncode(JSON.stringify(header))}.` +
    `${base64UrlEncode(JSON.stringify(payload))}`;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(unsignedToken),
  );

  return `${unsignedToken}.${base64UrlEncode(signature)}`;
}

async function verifyToken(token, secret) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [headerPart, payloadPart, signaturePart] = parts;

    const header = JSON.parse(
      new TextDecoder().decode(base64UrlDecode(headerPart)),
    );

    if (header.alg !== "HS256" || header.typ !== "JWT") return null;

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );

    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      base64UrlDecode(signaturePart),
      new TextEncoder().encode(`${headerPart}.${payloadPart}`),
    );

    if (!valid) return null;

    const payload = JSON.parse(
      new TextDecoder().decode(base64UrlDecode(payloadPart)),
    );

    if (!payload.sub || !payload.exp) return null;
    if (payload.exp <= Math.floor(Date.now() / 1000)) return null;

    return payload;
  } catch {
    return null;
  }
}

async function verifyPassword(password, storedHash) {
  try {
    storedHash = String(storedHash || "").trim();

    const [salt, expectedHash] = storedHash.split(":");

    if (!salt || !expectedHash) return false;

    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveBits"],
    );

    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: new TextEncoder().encode(salt),
        iterations: 310000,
        hash: "SHA-256",
      },
      keyMaterial,
      256,
    );

    const actualHash = Array.from(new Uint8Array(derivedBits))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");

    if (actualHash.length !== expectedHash.length) return false;

    let difference = 0;
    for (let i = 0; i < actualHash.length; i++) {
      difference |= actualHash.charCodeAt(i) ^ expectedHash.charCodeAt(i);
    }

    return difference === 0;
  } catch {
    return false;
  }
}

async function authenticate(request, env) {
  const authorization = request.headers.get("Authorization");

  if (!authorization?.startsWith("Bearer ")) return null;
  if (!env.JWT_SECRET) return null;

  const token = authorization.slice(7);
  return verifyToken(token, env.JWT_SECRET);
}

export default {
  async fetch(request, env) {
    // IMPORTANT: Define URL and CORS headers before checking any routes.
    const headers = corsHeaders(request, env);
    const url = new URL(request.url);

    // Handle browser CORS preflight requests first.
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    // API health check
    if (url.pathname === "/") {
      return json(
        {
          status: "success",
          message: "Adventurers Club API is running!",
        },
        200,
        headers,
      );
    }

    // Public: initialize a booking and Paystack payment
    if (
      url.pathname === "/api/bookings/initialize" &&
      request.method === "POST"
    ) {
      let client;

      try {
        if (!env.PAYSTACK_SECRET_KEY) {
          return json(
            { status: "error", message: "Payment service is not configured." },
            500,
            headers,
          );
        }

        if (!env.MONGODB_URI) {
          return json(
            { status: "error", message: "Database is not configured." },
            500,
            headers,
          );
        }

        const body = await request.json();

        const fullName = String(body.fullName || "").trim();
        const email = String(body.email || "")
          .trim()
          .toLowerCase();
        const phone = String(body.phone || "").trim();
        const adventureId = String(body.adventureId || "").trim();

        if (!fullName || !email || !phone || !adventureId) {
          return json(
            {
              status: "error",
              message:
                "Please provide your name, email, phone number and adventure.",
            },
            400,
            headers,
          );
        }

        if (
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
          !/^[a-fA-F0-9]{24}$/.test(adventureId)
        ) {
          return json(
            { status: "error", message: "Invalid email or adventure ID." },
            400,
            headers,
          );
        }

        client = new MongoClient(env.MONGODB_URI);
        await client.connect();

        const db = client.db(DB_NAME);

        const adventure = await db.collection("adventures").findOne({
          _id: new ObjectId(adventureId),
          status: "published",
          featured: true,
          bookingOpen: true,
          departureAt: { $gte: new Date() },
        });

        if (!adventure) {
          return json(
            {
              status: "error",
              message: "This adventure is not currently available for booking.",
            },
            404,
            headers,
          );
        }

        if (!Number.isSafeInteger(adventure.price) || adventure.price <= 0) {
          return json(
            {
              status: "error",
              message: "This adventure has an invalid price.",
            },
            400,
            headers,
          );
        }

        const confirmedBookings = await db
          .collection("bookings")
          .countDocuments({
            adventureId: new ObjectId(adventureId),
            status: "confirmed",
          });

        if (confirmedBookings >= adventure.capacity) {
          return json(
            {
              status: "error",
              message: "Sorry, this adventure is fully booked.",
            },
            409,
            headers,
          );
        }

        const now = new Date();
        const bookingId = new ObjectId();
        const reference = `AC${crypto.randomUUID().replace(/-/g, "")}`;

        const amountNaira = adventure.price;
        const amountKobo = amountNaira * 100;

        if (!Number.isSafeInteger(amountKobo)) {
          return json(
            { status: "error", message: "Invalid payment amount." },
            400,
            headers,
          );
        }

        const booking = {
          _id: bookingId,
          adventureId: new ObjectId(adventureId),
          adventureTitle: adventure.title,
          fullName,
          email,
          phone,
          amount: amountNaira,
          currency: "NGN",
          status: "pending",
          createdAt: now,
          updatedAt: now,
        };

        await db.collection("bookings").insertOne(booking);

        const paystackResponse = await fetch(
          "https://api.paystack.co/transaction/initialize",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              email,
              amount: amountKobo,
              currency: "NGN",
              reference,
              callback_url: `${env.FRONTEND_ORIGIN}/payment-callback`,
              metadata: {
                bookingId: bookingId.toString(),
                adventureId,
                fullName,
                phone,
              },
            }),
          },
        );

        const paystackData = await paystackResponse.json();

        if (!paystackResponse.ok || !paystackData.status) {
          await db.collection("bookings").updateOne(
            { _id: bookingId },
            {
              $set: {
                status: "initialization_failed",
                updatedAt: new Date(),
              },
            },
          );

          console.error("PAYSTACK INITIALIZATION ERROR:", paystackData);

          return json(
            {
              status: "error",
              message: "Could not initialize payment. Please try again.",
            },
            502,
            headers,
          );
        }

        await db.collection("payments").insertOne({
          bookingId: bookingId.toString(),
          adventureId: new ObjectId(adventureId),
          reference,
          amount: amountNaira,
          amountKobo,
          currency: "NGN",
          status: "pending",
          createdAt: now,
        });

        return json(
          {
            status: "success",
            message: "Payment initialized successfully.",
            bookingId: bookingId.toString(),
            reference,
            authorizationUrl: paystackData.data.authorization_url,
          },
          200,
          headers,
        );
      } catch (error) {
        console.error("BOOKING PAYMENT ERROR:", error);

        return json(
          {
            status: "error",
            message: "Something went wrong while creating your booking.",
          },
          500,
          headers,
        );
      } finally {
        if (client) await client.close();
      }
    }

    // Public: verify a Paystack payment
    if (url.pathname === "/api/payments/verify" && request.method === "POST") {
      let client;

      try {
        if (!env.PAYSTACK_SECRET_KEY) {
          return json(
            { status: "error", message: "Payment service is not configured." },
            500,
            headers,
          );
        }

        const body = await request.json();
        const reference = String(body.reference || "").trim();

        if (!reference || !/^[a-zA-Z0-9._=-]{1,100}$/.test(reference)) {
          return json(
            {
              status: "error",
              message: "A valid payment reference is required.",
            },
            400,
            headers,
          );
        }

        client = new MongoClient(env.MONGODB_URI);
        await client.connect();

        const db = client.db(DB_NAME);
        const payments = db.collection("payments");
        const bookings = db.collection("bookings");

        const payment = await payments.findOne({ reference });

        if (!payment) {
          return json(
            { status: "error", message: "Payment record not found." },
            404,
            headers,
          );
        }

        // Repeated verification returns the same receipt details without
        // creating another confirmation or contacting Paystack again.
        if (payment.status === "verified") {
          if (!/^[a-fA-F0-9]{24}$/.test(payment.bookingId || "")) {
            return json(
              {
                status: "error",
                message: "Invalid associated booking record.",
              },
              500,
              headers,
            );
          }

          const booking = await bookings.findOne({
            _id: new ObjectId(payment.bookingId),
          });

          if (!booking) {
            return json(
              { status: "error", message: "Associated booking was not found." },
              404,
              headers,
            );
          }

          const adventure = await db.collection("adventures").findOne({
            _id: booking.adventureId,
          });

          return json(
            {
              status: "success",
              message: "Payment has already been verified.",
              verified: true,
              receipt: {
                bookingId: booking._id.toString(),
                customerName: booking.fullName || "",
                email: booking.email || "",
                phone: booking.phone || "",
                adventureTitle:
                  booking.adventureTitle || adventure?.title || "",
                destination: adventure?.destination || "",
                departureAt: adventure?.departureAt || null,
                amount: payment.amount,
                currency: payment.currency || "NGN",
                reference: payment.reference,
                paidAt: payment.verifiedAt || payment.createdAt || null,
                paymentStatus: "PAID",
              },
            },
            200,
            headers,
          );
        }

        const paystackResponse = await fetch(
          `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
            },
          },
        );

        const paystackResult = await paystackResponse.json();

        if (
          !paystackResponse.ok ||
          !paystackResult.status ||
          !paystackResult.data
        ) {
          console.error("PAYSTACK VERIFICATION ERROR:", paystackResult);

          return json(
            {
              status: "error",
              message: "Could not verify this payment. Please try again.",
            },
            502,
            headers,
          );
        }

        const transaction = paystackResult.data;

        // Check the actual transaction details against our database.
        if (
          transaction.reference !== reference ||
          transaction.status !== "success" ||
          transaction.currency !== "NGN" ||
          transaction.amount !== payment.amountKobo
        ) {
          return json(
            {
              status: "error",
              message:
                "Payment has not been confirmed. Please contact us if you were charged.",
              verified: false,
            },
            400,
            headers,
          );
        }

        if (!/^[a-fA-F0-9]{24}$/.test(payment.bookingId || "")) {
          return json(
            { status: "error", message: "Invalid associated booking record." },
            500,
            headers,
          );
        }

        const booking = await bookings.findOne({
          _id: new ObjectId(payment.bookingId),
        });

        if (!booking) {
          return json(
            { status: "error", message: "Associated booking was not found." },
            404,
            headers,
          );
        }

        // Store one timestamp and reuse it in the receipt response.
        const verifiedAt = new Date();

        // Update only a payment that is still pending.
        const paymentUpdate = await payments.updateOne(
          {
            _id: payment._id,
            status: "pending",
          },
          {
            $set: {
              status: "verified",
              verifiedAt,
              paystackTransactionId: transaction.id,
            },
          },
        );

        if (paymentUpdate.modifiedCount === 0) {
          const latestPayment = await payments.findOne({
            _id: payment._id,
          });

          if (latestPayment?.status !== "verified") {
            return json(
              {
                status: "error",
                message: "Payment verification is still being processed.",
              },
              409,
              headers,
            );
          }
        }

        await bookings.updateOne(
          {
            _id: booking._id,
            status: "pending",
          },
          {
            $set: {
              status: "confirmed",
              updatedAt: new Date(),
            },
          },
        );

        const adventure = await db.collection("adventures").findOne({
          _id: booking.adventureId,
        });

        return json(
          {
            status: "success",
            message: "Payment verified and booking confirmed!",
            verified: true,
            receipt: {
              bookingId: booking._id.toString(),
              customerName: booking.fullName || "",
              email: booking.email || "",
              phone: booking.phone || "",
              adventureTitle: booking.adventureTitle || adventure?.title || "",
              destination: adventure?.destination || "",
              departureAt: adventure?.departureAt || null,
              amount: payment.amount,
              currency: payment.currency || "NGN",
              reference: payment.reference,
              paidAt: verifiedAt,
              paymentStatus: "PAID",
            },
          },
          200,
          headers,
        );
      } catch (error) {
        console.error("PAYMENT VERIFICATION ERROR:", error);

        return json(
          {
            status: "error",
            message: "Something went wrong while verifying payment.",
          },
          500,
          headers,
        );
      } finally {
        if (client) await client.close();
      }
    }

    // Public: get the currently featured adventure
    if (
      url.pathname === "/api/adventures/featured" &&
      request.method === "GET"
    ) {
      let client;

      try {
        client = new MongoClient(env.MONGODB_URI);
        await client.connect();

        const db = client.db(DB_NAME);

        const adventure = await db.collection("adventures").findOne(
          {
            featured: true,
            status: "published",
            departureAt: { $gte: new Date() },
          },
          {
            projection: {
              title: 1,
              destination: 1,
              description: 1,
              photos: 1,
              departureAt: 1,
              price: 1,
              currency: 1,
              capacity: 1,
              featured: 1,
              bookingOpen: 1,
            },
          },
        );

        return json(
          {
            status: "success",
            adventure: adventure || null,
          },
          200,
          headers,
        );
      } catch (error) {
        console.error("PUBLIC ADVENTURE ERROR:", error);

        return json(
          {
            status: "error",
            message: "Could not load the featured adventure.",
          },
          500,
          headers,
        );
      } finally {
        if (client) await client.close();
      }
    }

    // Admin login using password only
    // Admin login using plain password
    if (url.pathname === "/api/admin/login" && request.method === "POST") {
      try {
        const body = await request.json();
        const password = String(body.password || "");

        if (!password) {
          return json(
            { status: "error", message: "Password is required." },
            400,
            headers,
          );
        }

        if (!env.ADMIN_PASSWORD || !env.JWT_SECRET) {
          console.error("Admin authentication configuration is incomplete.");

          return json(
            {
              status: "error",
              message: "Admin authentication is not configured.",
            },
            500,
            headers,
          );
        }

        if (password !== env.ADMIN_PASSWORD) {
          return json(
            { status: "error", message: "Incorrect password." },
            401,
            headers,
          );
        }

        const token = await createToken("admin", env.JWT_SECRET);

        return json(
          {
            status: "success",
            message: "Login successful.",
            token,
            admin: { email: env.ADMIN_EMAIL || "admin" },
            expiresIn: TOKEN_LIFETIME,
          },
          200,
          headers,
        );
      } catch (error) {
        console.error("ADMIN LOGIN ERROR:", error);

        return json(
          { status: "error", message: "Login process failed." },
          500,
          headers,
        );
      }
    }
    // Protected admin identity check
    if (url.pathname === "/api/admin/me" && request.method === "GET") {
      const admin = await authenticate(request, env);

      if (!admin) {
        return json(
          { status: "error", message: "Unauthorized. Please log in again." },
          401,
          headers,
        );
      }

      return json(
        {
          status: "success",
          admin: { email: admin.sub },
        },
        200,
        headers,
      );
    }

    // Admin dashboard overview
    if (url.pathname === "/api/admin/dashboard" && request.method === "GET") {
      const admin = await authenticate(request, env);

      if (!admin) {
        return json(
          { status: "error", message: "Unauthorized. Please log in again." },
          401,
          headers,
        );
      }

      let client;

      try {
        client = new MongoClient(env.MONGODB_URI);
        await client.connect();

        const db = client.db(DB_NAME);

        const totalBookings = await db
          .collection("bookings")
          .countDocuments({});

        const successfulPayments = await db
          .collection("payments")
          .countDocuments({ status: "verified" });

        const revenueResult = await db
          .collection("payments")
          .aggregate([
            { $match: { status: "verified" } },
            {
              $group: {
                _id: null,
                total: { $sum: "$amount" },
              },
            },
          ])
          .toArray();

        const upcomingAdventure = await db
          .collection("adventures")
          .find({
            featured: true,
            status: "published",
            departureAt: { $gte: new Date() },
          })
          .sort({ departureAt: 1 })
          .project({
            destination: 1,
            title: 1,
            departureAt: 1,
            price: 1,
            capacity: 1,
          })
          .next();

        return json(
          {
            status: "success",
            dashboard: {
              totalBookings,
              successfulPayments,
              totalRevenue: revenueResult[0]?.total || 0,
              currency: "NGN",
              upcomingAdventure,
            },
          },
          200,
          headers,
        );
      } catch (error) {
        console.error("DASHBOARD ERROR:", error);

        return json(
          {
            status: "error",
            message: "Could not load dashboard information.",
          },
          500,
          headers,
        );
      } finally {
        if (client) await client.close();
      }
    }

    // Admin: list all adventures
    if (url.pathname === "/api/admin/adventures" && request.method === "GET") {
      const admin = await authenticate(request, env);

      if (!admin) {
        return json(
          { status: "error", message: "Unauthorized." },
          401,
          headers,
        );
      }

      let client;

      try {
        client = new MongoClient(env.MONGODB_URI);
        await client.connect();

        const db = client.db(DB_NAME);

        const adventures = await db
          .collection("adventures")
          .find({})
          .sort({ createdAt: -1 })
          .toArray();

        return json({ status: "success", adventures }, 200, headers);
      } catch (error) {
        console.error("LIST ADVENTURES ERROR:", error);

        return json(
          { status: "error", message: "Could not load adventures." },
          500,
          headers,
        );
      } finally {
        if (client) await client.close();
      }
    }

    // Admin: create an adventure
    if (url.pathname === "/api/admin/adventures" && request.method === "POST") {
      const admin = await authenticate(request, env);

      if (!admin) {
        return json(
          { status: "error", message: "Unauthorized." },
          401,
          headers,
        );
      }

      let client;

      try {
        const body = await request.json();

        const title = String(body.title || "").trim();
        const destination = String(body.destination || "").trim();
        const description = String(body.description || "").trim();
        const departureAt = new Date(body.departureAt);
        const price = Number(body.price);
        const capacity = Number(body.capacity);

        if (
          !title ||
          !destination ||
          !description ||
          !body.departureAt ||
          Number.isNaN(departureAt.getTime()) ||
          !Number.isInteger(price) ||
          price < 0 ||
          !Number.isInteger(capacity) ||
          capacity < 1
        ) {
          return json(
            {
              status: "error",
              message:
                "Provide a title, destination, description, valid departure date, whole-number price and positive capacity.",
            },
            400,
            headers,
          );
        }

        const status = body.status || "draft";

        if (
          !["draft", "published", "completed", "cancelled"].includes(status)
        ) {
          return json(
            { status: "error", message: "Invalid adventure status." },
            400,
            headers,
          );
        }

        const featured = body.featured === true;
        const bookingOpen = body.bookingOpen === true;

        if (status !== "published" && (featured || bookingOpen)) {
          return json(
            {
              status: "error",
              message:
                "Only published adventures can be featured or accept bookings.",
            },
            400,
            headers,
          );
        }

        const photos = Array.isArray(body.photos)
          ? body.photos.filter(
              (photo) =>
                typeof photo === "string" && /^https:\/\//i.test(photo),
            )
          : [];

        client = new MongoClient(env.MONGODB_URI);
        await client.connect();

        const db = client.db(DB_NAME);
        const adventuresCollection = db.collection("adventures");

        if (featured) {
          const existingFeatured = await adventuresCollection.findOne({
            featured: true,
            status: "published",
          });

          if (existingFeatured) {
            return json(
              {
                status: "error",
                message:
                  "Another adventure is already featured. Unfeature it before featuring this one.",
              },
              409,
              headers,
            );
          }
        }

        const adventure = {
          title,
          destination,
          description,
          photos,
          departureAt,
          price,
          currency: "NGN",
          capacity,
          status,
          featured,
          bookingOpen,
          createdAt: new Date(),
          updatedAt: new Date(),
          createdBy: admin.sub,
        };

        const result = await adventuresCollection.insertOne(adventure);

        return json(
          {
            status: "success",
            message: "Adventure created successfully.",
            adventure: {
              ...adventure,
              _id: result.insertedId,
            },
          },
          201,
          headers,
        );
      } catch (error) {
        console.error("CREATE ADVENTURE ERROR:", error);

        return json(
          { status: "error", message: "Could not create adventure." },
          500,
          headers,
        );
      } finally {
        if (client) await client.close();
      }
    }

    // Match an individual adventure ID for edit and delete routes.
    const adventureMatch = url.pathname.match(
      /^\/api\/admin\/adventures\/([a-f\d]{24})$/i,
    );

    // Admin: edit an adventure
    if (adventureMatch && request.method === "PATCH") {
      const admin = await authenticate(request, env);

      if (!admin) {
        return json(
          { status: "error", message: "Unauthorized." },
          401,
          headers,
        );
      }

      let client;

      try {
        const body = await request.json();
        const updates = {};

        const allowedFields = ["title", "destination", "description"];

        for (const field of allowedFields) {
          if (typeof body[field] === "string" && body[field].trim()) {
            updates[field] = body[field].trim();
          }
        }

        if (body.photos !== undefined) {
          if (
            !Array.isArray(body.photos) ||
            !body.photos.every(
              (photo) =>
                typeof photo === "string" && /^https:\/\//i.test(photo),
            )
          ) {
            return json(
              { status: "error", message: "Photos must be HTTPS URLs." },
              400,
              headers,
            );
          }

          updates.photos = body.photos;
        }

        if (body.departureAt !== undefined) {
          const date = new Date(body.departureAt);

          if (!body.departureAt || Number.isNaN(date.getTime())) {
            return json(
              { status: "error", message: "Invalid departure date." },
              400,
              headers,
            );
          }

          updates.departureAt = date;
        }

        if (body.price !== undefined) {
          if (!Number.isInteger(body.price) || body.price < 0) {
            return json(
              {
                status: "error",
                message: "Price must be a whole number in naira.",
              },
              400,
              headers,
            );
          }

          updates.price = body.price;
        }

        if (body.capacity !== undefined) {
          if (!Number.isInteger(body.capacity) || body.capacity < 1) {
            return json(
              {
                status: "error",
                message: "Capacity must be a positive whole number.",
              },
              400,
              headers,
            );
          }

          updates.capacity = body.capacity;
        }

        if (body.status !== undefined) {
          if (
            !["draft", "published", "completed", "cancelled"].includes(
              body.status,
            )
          ) {
            return json(
              { status: "error", message: "Invalid adventure status." },
              400,
              headers,
            );
          }

          updates.status = body.status;

          if (body.status !== "published") {
            updates.featured = false;
            updates.bookingOpen = false;
          }
        }

        if (body.featured !== undefined) {
          if (typeof body.featured !== "boolean") {
            return json(
              { status: "error", message: "Featured must be true or false." },
              400,
              headers,
            );
          }

          updates.featured = body.featured;
        }

        if (body.bookingOpen !== undefined) {
          if (typeof body.bookingOpen !== "boolean") {
            return json(
              {
                status: "error",
                message: "Booking status must be true or false.",
              },
              400,
              headers,
            );
          }

          updates.bookingOpen = body.bookingOpen;
        }

        client = new MongoClient(env.MONGODB_URI);
        await client.connect();

        const db = client.db(DB_NAME);
        const collection = db.collection("adventures");
        const id = new ObjectId(adventureMatch[1]);

        const existing = await collection.findOne({ _id: id });

        if (!existing) {
          return json(
            { status: "error", message: "Adventure not found." },
            404,
            headers,
          );
        }

        const finalStatus = updates.status ?? existing.status;
        const finalFeatured = updates.featured ?? existing.featured;
        const finalBookingOpen = updates.bookingOpen ?? existing.bookingOpen;

        if (
          finalStatus !== "published" &&
          (finalFeatured || finalBookingOpen)
        ) {
          return json(
            {
              status: "error",
              message:
                "Only published adventures can be featured or accept bookings.",
            },
            400,
            headers,
          );
        }

        if (finalFeatured) {
          const anotherFeatured = await collection.findOne({
            _id: { $ne: id },
            featured: true,
            status: "published",
          });

          if (anotherFeatured) {
            return json(
              {
                status: "error",
                message:
                  "Another adventure is already featured. Unfeature it first.",
              },
              409,
              headers,
            );
          }
        }

        updates.updatedAt = new Date();

        await collection.updateOne({ _id: id }, { $set: updates });

        const updatedAdventure = await collection.findOne({ _id: id });

        return json(
          {
            status: "success",
            message: "Adventure updated successfully.",
            adventure: updatedAdventure,
          },
          200,
          headers,
        );
      } catch (error) {
        console.error("UPDATE ADVENTURE ERROR:", error);

        return json(
          { status: "error", message: "Could not update adventure." },
          500,
          headers,
        );
      } finally {
        if (client) await client.close();
      }
    }

    // Admin: delete an adventure only when it has no related bookings/payments
    if (adventureMatch && request.method === "DELETE") {
      const admin = await authenticate(request, env);

      if (!admin) {
        return json(
          { status: "error", message: "Unauthorized." },
          401,
          headers,
        );
      }

      let client;

      try {
        client = new MongoClient(env.MONGODB_URI);
        await client.connect();

        const db = client.db(DB_NAME);
        const adventures = db.collection("adventures");
        const bookings = db.collection("bookings");
        const payments = db.collection("payments");
        const id = new ObjectId(adventureMatch[1]);

        const adventure = await adventures.findOne({ _id: id });

        if (!adventure) {
          return json(
            { status: "error", message: "Adventure not found." },
            404,
            headers,
          );
        }

        const relatedBookings = await bookings
          .find({
            adventureId: { $in: [id, id.toString()] },
          })
          .project({ _id: 1 })
          .toArray();

        if (relatedBookings.length > 0) {
          return json(
            {
              status: "error",
              message:
                "This adventure cannot be deleted because it has bookings. Keep the record and change its status to completed or cancelled instead.",
              relatedBookings: relatedBookings.length,
            },
            409,
            headers,
          );
        }

        const relatedPayment = await payments.findOne({
          adventureId: { $in: [id, id.toString()] },
        });

        if (relatedPayment) {
          return json(
            {
              status: "error",
              message:
                "This adventure cannot be deleted because it has payment records. Keep the record for financial history.",
            },
            409,
            headers,
          );
        }

        await adventures.deleteOne({ _id: id });

        return json(
          {
            status: "success",
            message: "Adventure deleted successfully.",
            deletedId: id.toString(),
          },
          200,
          headers,
        );
      } catch (error) {
        console.error("DELETE ADVENTURE ERROR:", error);

        return json(
          { status: "error", message: "Could not delete adventure." },
          500,
          headers,
        );
      } finally {
        if (client) await client.close();
      }
    }

    // Admin: list travellers with verified payments
    if (
      url.pathname === "/api/admin/paid-travellers" &&
      request.method === "GET"
    ) {
      const admin = await authenticate(request, env);

      if (!admin) {
        return json(
          { status: "error", message: "Unauthorized." },
          401,
          headers,
        );
      }

      let client;

      try {
        client = new MongoClient(env.MONGODB_URI);
        await client.connect();

        const db = client.db(DB_NAME);

        const travellers = await db
          .collection("bookings")
          .aggregate([
            {
              $lookup: {
                from: "payments",
                let: { bookingId: { $toString: "$_id" } },
                pipeline: [
                  {
                    $match: {
                      status: "verified",
                      $expr: {
                        $eq: ["$bookingId", "$$bookingId"],
                      },
                    },
                  },
                  {
                    $sort: { verifiedAt: -1 },
                  },
                ],
                as: "verifiedPayments",
              },
            },
            {
              $match: {
                "verifiedPayments.0": { $exists: true },
              },
            },
            {
              $project: {
                _id: 1,
                adventureId: 1,
                fullName: { $ifNull: ["$fullName", "$name"] },
                email: 1,
                phone: 1,
                bookingStatus: "$status",
                payment: {
                  $arrayElemAt: ["$verifiedPayments", 0],
                },
              },
            },
            {
              $sort: { "payment.verifiedAt": -1 },
            },
            {
              $limit: 200,
            },
          ])
          .toArray();

        return json(
          {
            status: "success",
            count: travellers.length,
            travellers,
          },
          200,
          headers,
        );
      } catch (error) {
        console.error("PAID TRAVELLERS ERROR:", error);

        return json(
          {
            status: "error",
            message: "Could not load paid travellers.",
          },
          500,
          headers,
        );
      } finally {
        if (client) await client.close();
      }
    }

    // Admin: list verified payments
    if (url.pathname === "/api/admin/payments" && request.method === "GET") {
      const admin = await authenticate(request, env);

      if (!admin) {
        return json(
          { status: "error", message: "Unauthorized." },
          401,
          headers,
        );
      }

      let client;

      try {
        client = new MongoClient(env.MONGODB_URI);
        await client.connect();

        const db = client.db(DB_NAME);

        const payments = await db
          .collection("payments")
          .aggregate([
            {
              $match: {
                status: "verified",
              },
            },
            {
              $lookup: {
                from: "bookings",
                let: { bookingId: "$bookingId" },
                pipeline: [
                  {
                    $match: {
                      $expr: {
                        $eq: [{ $toString: "$_id" }, "$$bookingId"],
                      },
                    },
                  },
                ],
                as: "booking",
              },
            },
            {
              $unwind: {
                path: "$booking",
                preserveNullAndEmptyArrays: true,
              },
            },
            {
              $project: {
                _id: 1,
                reference: 1,
                amount: 1,
                currency: 1,
                status: 1,
                verifiedAt: 1,
                fullName: {
                  $ifNull: ["$booking.fullName", "$booking.name"],
                },
                email: "$booking.email",
                phone: "$booking.phone",
              },
            },
            {
              $sort: {
                verifiedAt: -1,
              },
            },
            {
              $limit: 200,
            },
          ])
          .toArray();

        return json(
          {
            status: "success",
            count: payments.length,
            payments,
          },
          200,
          headers,
        );
      } catch (error) {
        console.error("PAYMENTS ERROR:", error);

        return json(
          {
            status: "error",
            message: "Could not load payments.",
          },
          500,
          headers,
        );
      } finally {
        if (client) await client.close();
      }
    }

    // MongoDB connection test
    if (url.pathname === "/api/db-test" && request.method === "GET") {
      let client;

      try {
        client = new MongoClient(env.MONGODB_URI);
        await client.connect();

        const db = client.db(DB_NAME);
        await db.command({ ping: 1 });

        return json(
          {
            status: "success",
            message: "MongoDB connected successfully!",
            database: DB_NAME,
          },
          200,
          headers,
        );
      } catch (error) {
        console.error("MongoDB connection error:", error.message);

        return json(
          {
            status: "error",
            message: "Could not connect to MongoDB. Check your configuration.",
          },
          500,
          headers,
        );
      } finally {
        if (client) await client.close();
      }
    }

    // Unknown route
    return json({ status: "error", message: "Route not found." }, 404, headers);
  },
};
