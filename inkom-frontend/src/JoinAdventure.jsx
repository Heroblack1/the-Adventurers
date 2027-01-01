import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  MapPin,
  Users,
  ShieldCheck,
  Mountain,
  Compass,
  Camera,
  Heart,
  CheckCircle,
} from "lucide-react";
import "./JoinAdventure.css";
import SiteNavbar from "./SiteNavbar";
import SiteFooter from "./SiteFooter";
import adventurersLogo from "./assets/The Adventurers Mountain Logo.png";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8787";

export default function JoinAdventure() {
  const [adventure, setAdventure] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadAdventure() {
      try {
        const response = await fetch(`${API_URL}/api/adventures/featured`);

        if (!response.ok) {
          throw new Error("Could not load the adventure.");
        }

        const data = await response.json();

        if (active) {
          setAdventure(data.adventure || null);
        }
      } catch {
        if (active) {
          setError("We couldn't load the adventure. Please try again later.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAdventure();

    return () => {
      active = false;
    };
  }, []);

  const closeMenu = () => setMenuOpen(false);

  const formatDate = (date) => {
    if (!date) return "Date to be announced";

    return new Date(date).toLocaleDateString("en-NG", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const formatPrice = (price, currency = "NGN") => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(price);
  };

  const handleBooking = async (event) => {
    event.preventDefault();
    setPaymentError("");

    if (!adventure) return;

    if (!adventure.bookingOpen) {
      setPaymentError("Bookings for this adventure have not opened yet.");
      return;
    }

    setPaymentLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/bookings/initialize`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          adventureId: adventure._id,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.status !== "success") {
        throw new Error(data.message || "Could not initialize your booking.");
      }

      if (!data.authorizationUrl) {
        throw new Error("Paystack did not return a checkout link.");
      }

      window.location.assign(data.authorizationUrl);
    } catch (err) {
      setPaymentError(err.message || "Something went wrong. Please try again.");
      setPaymentLoading(false);
    }
  };

  if (loading) {
    return (
      <main className="join-page">
        <SiteNavbar />

        <section className="trip-overview empty-adventure">
          <h2>Preparing your next adventure...</h2>
        </section>
      </main>
    );
  }

  if (error || !adventure) {
    return (
      <main className="join-page">
        <SiteNavbar />

        <section className="trip-overview">
          <div className="trip-main empty-adventure-content">
            <Compass size={40} />
            <span className="section-eyebrow">THE NEXT JOURNEY</span>
            <h2>Our next adventure is coming.</h2>
            <p>
              We're preparing something exciting. Check back soon to discover
              where we're heading next.
            </p>
            {error && <p>{error}</p>}
            <a href="/">
              Return to homepage <ArrowRight size={18} />
            </a>
          </div>
        </section>
      </main>
    );
  }

  const image =
    adventure.photos?.[0] ||
    "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?w=1200&q=85";

  return (
    <main className="join-page">
      <SiteNavbar />

      <section
        className="join-hero"
        style={{
          backgroundImage: `linear-gradient(rgba(7, 25, 19, 0.45), rgba(7, 25, 19, 0.65)), url("${image}")`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="join-hero-overlay"></div>

        <div className="join-hero-content">
          <span className="trip-label">OUR NEXT ADVENTURE</span>
          <h1>
            Discover. <em>Explore.</em>
          </h1>
          <p>{adventure.description}</p>

          <a href="#trip-details" className="hero-cta">
            Explore this adventure <ArrowRight size={18} />
          </a>
        </div>

        <div className="hero-location">
          <MapPin size={17} />
          {adventure.destination}
        </div>
      </section>

      <section className="trip-overview" id="trip-details">
        <div className="trip-main empty-adventure-content">
          <span className="section-eyebrow">THE EXPERIENCE</span>
          <h2>
            Your next story
            <br />
            starts here.
          </h2>

          <p>{adventure.description}</p>

          <p>
            Join The Adventurers Club as we discover the beauty of Nigeria, meet
            fellow explorers and create unforgettable memories together.
          </p>

          <div className="trip-facts">
            <div>
              <CalendarDays />
              <span>
                <b>{formatDate(adventure.departureAt)}</b>
                <small>Adventure date</small>
              </span>
            </div>

            <div>
              <MapPin />
              <span>
                <b>{adventure.destination}</b>
                <small>Destination</small>
              </span>
            </div>

            <div>
              <Users />
              <span>
                <b>{adventure.capacity} spaces</b>
                <small>Maximum group capacity</small>
              </span>
            </div>
          </div>

          <div className="itinerary">
            <h3>Make memories with us</h3>

            <div className="itinerary-item">
              <span>01</span>
              <div>
                <b>Discover</b>
                <p>Explore somewhere new and discover its beauty.</p>
              </div>
            </div>

            <div className="itinerary-item">
              <span>02</span>
              <div>
                <b>Experience</b>
                <p>Enjoy the destination and take in the surroundings.</p>
              </div>
            </div>

            <div className="itinerary-item">
              <span>03</span>
              <div>
                <b>Connect</b>
                <p>Meet fellow adventurers and make lasting memories.</p>
              </div>
            </div>
          </div>
        </div>

        <aside className="booking-card">
          <div className="booking-image">
            <img src={image} alt={adventure.title} />
            <span>FEATURED ADVENTURE</span>
          </div>

          <div className="booking-content">
            <span className="booking-kicker">YOUR NEXT EXPERIENCE</span>
            <h3>{adventure.title}</h3>

            <div className="booking-location">
              <MapPin size={16} />
              {adventure.destination}
            </div>

            <div className="price-area">
              <small>PRICE PER PERSON</small>
              <h2>{formatPrice(adventure.price, adventure.currency)}</h2>
            </div>

            <div className="booking-summary">
              <div>
                <CalendarDays />
                <span>{formatDate(adventure.departureAt)}</span>
              </div>
              <div>
                <Users />
                <span>Group adventure</span>
              </div>
            </div>

            <div className="booking-form-section">
              <h3>Reserve your spot</h3>
              <p>Enter your details to continue to secure checkout.</p>

              <form onSubmit={handleBooking}>
                <label htmlFor="fullName">Full name</label>
                <input
                  id="fullName"
                  type="text"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  minLength={2}
                  autoComplete="name"
                />

                <label htmlFor="email">Email address</label>
                <input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />

                <label htmlFor="phone">Phone number</label>
                <input
                  id="phone"
                  type="tel"
                  placeholder="e.g. 08012345678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  autoComplete="tel"
                />

                {paymentError && (
                  <p role="alert" style={{ color: "#b42318" }}>
                    {paymentError}
                  </p>
                )}

                <button
                  type="submit"
                  className="payment-button"
                  disabled={paymentLoading || !adventure.bookingOpen}
                >
                  {paymentLoading
                    ? "Connecting to Paystack..."
                    : adventure.bookingOpen
                      ? "Join this Adventure"
                      : "Bookings Opening Soon"}
                  {!paymentLoading && <ArrowRight size={19} />}
                </button>
              </form>
            </div>

            <p className="secure-note">
              <ShieldCheck size={16} />
              Secure payment powered by Paystack
            </p>
          </div>
        </aside>
      </section>

      <section className="included-section">
        <div className="included-heading">
          <span className="section-eyebrow">THE ADVENTURERS CLUB</span>
          <h2>More than just a trip.</h2>
          <p>
            Discover new places, experience Nigeria and connect with a community
            of explorers.
          </p>
        </div>

        <div className="included-grid">
          <div className="included-item">
            <span>
              <Compass size={21} />
            </span>
            <p>Discover amazing destinations</p>
          </div>
          <div className="included-item">
            <span>
              <Camera size={21} />
            </span>
            <p>Capture unforgettable moments</p>
          </div>
          <div className="included-item">
            <span>
              <Heart size={21} />
            </span>
            <p>Connect with fellow adventurers</p>
          </div>
          <div className="included-item">
            <span>
              <CheckCircle size={21} />
            </span>
            <p>Experience the beauty of Nigeria</p>
          </div>
        </div>
      </section>

      <section className="join-bottom">
        <span>DON'T JUST HEAR ABOUT NIGERIA. EXPERIENCE IT.</span>
        <h2>
          Your next great story
          <br />
          starts here.
        </h2>
        <a href="#trip-details">
          I'm ready to explore <ArrowRight size={18} />
        </a>
      </section>

      <SiteFooter />
    </main>
  );
}
