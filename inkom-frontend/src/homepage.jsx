// import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  MapPin,
  Users,
  Compass,
  Camera,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import SiteNavbar from "./SiteNavbar";
import SiteFooter from "./SiteFooter";
import "./Home.css";
const HERO_VIDEO =
  "https://res.cloudinary.com/dbpykrfeg/video/upload/v1798797882/10727080-uhd_3840_2160_30fps_cndq8r.mp4";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8787";

// Images from the Erin-Ijesa Development Association's Olumirin Waterfalls photo story
// and Wikimedia Commons photographs of Nigerian landmarks.
const destinations = [
  {
    name: "Erin-Ijesha Waterfalls",
    state: "Osun State",
    image:
      "https://erin-ijesa-cms-media-s3.s3.amazonaws.com/public/WF3-640x1024.jpeg",
    className: "destination-tall",
  },
  {
    name: "Zuma Rock",
    state: "Abuja / Niger State",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Zuma%20Rock.jpg?width=1200",
  },
  {
    name: "Olumo Rock",
    state: "Abeokuta, Ogun State",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/OlumoRock%20Ogun%20State.jpg?width=1200",
  },
  {
    name: "A day in nature",
    state: "Discover somewhere new",
    image:
      "https://erin-ijesa-cms-media-s3.s3.amazonaws.com/public/WF2-731x1024.jpeg",
  },
];

function getCountdown(departureAt, now) {
  const difference = new Date(departureAt).getTime() - now;
  if (!Number.isFinite(difference) || difference <= 0) return null;
  const totalSeconds = Math.floor(difference / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

export default function Home() {
  const [adventure, setAdventure] = useState(null);
  const [adventureLoading, setAdventureLoading] = useState(true);
  const [adventureError, setAdventureError] = useState("");
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function loadAdventure() {
      try {
        const response = await fetch(`${API_URL}/api/adventures/featured`);
        if (!response.ok)
          throw new Error("Could not load the featured adventure.");
        const data = await response.json();
        if (isMounted) setAdventure(data.adventure || null);
      } catch {
        if (isMounted)
          setAdventureError(
            "We couldn't load the next adventure. Please try again later.",
          );
      } finally {
        if (isMounted) setAdventureLoading(false);
      }
    }
    loadAdventure();
    return () => {
      isMounted = false;
    };
  }, []);

  const countdown = adventure ? getCountdown(adventure.departureAt, now) : null;
  const departureDate = adventure ? new Date(adventure.departureAt) : null;
  const validDepartureDate =
    departureDate && !Number.isNaN(departureDate.getTime());
  const formattedPrice = adventure
    ? new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: adventure.currency || "NGN",
        maximumFractionDigits: 0,
      }).format(Number(adventure.price) || 0)
    : "";
  const countdownUnits = countdown
    ? [
        ["Days", countdown.days],
        ["Hours", countdown.hours],
        ["Minutes", countdown.minutes],
        ["Seconds", countdown.seconds],
      ]
    : [];

  return (
    <main className="adventure-site" id="home">
      <SiteNavbar />

      {/* Countdown remains the first section below the navigation. */}
      <section className="top-countdown">
        <div className="countdown-inner">
          <div className="countdown-intro">
            <span className="eyebrow-light">
              <i /> THE NEXT ADVENTURE IS APPROACHING
            </span>
            <h2>
              {adventureLoading
                ? "Something exciting is coming."
                : adventure
                  ? adventure.title
                  : "Your next adventure awaits."}
            </h2>
            <p>
              {adventure
                ? `We're getting ready to explore ${adventure.destination}.`
                : "Get ready to explore Nigeria and make new memories."}
            </p>
          </div>
          <div className="countdown-timer">
            {countdown ? (
              countdownUnits.map(([label, value]) => (
                <div className="countdown-unit" key={label}>
                  <strong>{String(value).padStart(2, "0")}</strong>
                  <span>{label}</span>
                </div>
              ))
            ) : (
              <div className="countdown-message">
                {adventureLoading
                  ? "Preparing the next trip..."
                  : adventure
                    ? "This adventure has begun!"
                    : "Our next adventure is coming soon!"}
              </div>
            )}
          </div>
          {adventure && countdown && (
            <a className="countdown-link" href="#adventure">
              See the trip <ArrowUpRight size={16} />
            </a>
          )}
        </div>
      </section>

      {/* Video-led hero: the still image is retained as a fallback behind the iframe. */}
      <section className="hero-video-section">
        <div className="hero-video-fallback" />
        <video
          className="hero-video"
          src={HERO_VIDEO}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
        />
        <div className="hero-video-shade" />
        <div className="hero-copy">
          <span className="hero-kicker">
            <Compass size={15} /> THE ADVENTURE IS CLOSER THAN YOU THINK
          </span>
          <h1>
            Find your place.
            <br />
            <em>Make your memories.</em>
          </h1>
          <p>
            We find incredible places across Nigeria, pick a day, bring good
            people together and go have a proper good time.
          </p>
          <div className="hero-buttons">
            <a href="#adventure" className="btn-primary">
              Come explore with us <ArrowRight size={18} />
            </a>
            <a href="#destinations" className="btn-ghost">
              Explore destinations
            </a>
          </div>
          <div className="hero-caption">
            {/* <span /> NOW SHOWING: OLUMIRIN WATERFALLS · OSUN STATE */}
          </div>
        </div>
        <div className="hero-scroll">
          SCROLL TO EXPLORE <span>↓</span>
        </div>
      </section>

      {/* Short, clear pitch with a real destination photograph. */}
      <section className="intro-section">
        <div className="intro-photo-wrap">
          <img
            src="https://erin-ijesa-cms-media-s3.s3.amazonaws.com/public/WF2-731x1024.jpeg"
            alt="Visitors enjoying Olumirin Waterfalls in Erin-Ijesa, Osun State"
          />
          <span className="photo-stamp">
            SEE NIGERIA
            <br />
            DIFFERENTLY
          </span>
        </div>
        <div className="intro-copy">
          <span className="section-eyebrow">LESS PLANNING. MORE LIVING.</span>
          <h2>
            We pick the place.
            <br />
            <em>You bring the energy.</em>
          </h2>
          <p>
            From waterfalls and mountains to beautiful hideaways and cultural
            experiences, Nigeria is full of places worth getting out of the
            house for.
          </p>
          <p>
            We choose an interesting destination, set a date and organise the
            adventure. You show up, meet your people, have fun and leave with
            memories.
          </p>
          <a href="#adventure" className="text-link">
            Find the next trip <ArrowUpRight size={17} />
          </a>
        </div>
      </section>

      {/* Destination image gallery */}
      <section className="destinations-section" id="destinations">
        <div className="section-heading">
          <div>
            <span className="section-eyebrow">A WHOLE COUNTRY TO DISCOVER</span>
            <h2>
              Nigeria is full of
              <br />
              <em>wow moments.</em>
            </h2>
          </div>
          <p>
            Here are just a few of the places and experiences that remind us how
            much beauty is waiting right here at home.
          </p>
        </div>
        <div className="destination-gallery">
          {destinations.map((place, index) => (
            <a
              href="#adventure"
              className={`destination-tile tile-${index + 1} ${place.className || ""}`}
              key={place.name}
            >
              <img
                src={place.image}
                alt={`${place.name}, ${place.state}`}
                loading="lazy"
              />
              <div className="tile-overlay">
                <span>{place.state}</span>
                <h3>{place.name}</h3>
                <b>
                  Explore with us <ArrowUpRight size={16} />
                </b>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Upcoming trip: existing API and booking logic retained. */}
      <section className="next-adventure-section" id="adventure">
        <div className="section-heading adventure-heading">
          <div>
            <span className="section-eyebrow">YOUR NEXT STORY STARTS HERE</span>
            <h2>
              So, where are we
              <br />
              <em>going next?</em>
            </h2>
          </div>
          <p>
            One date. One destination. A whole lot of memories waiting to
            happen.
          </p>
        </div>
        {adventureLoading ? (
          <div className="adventure-message">
            <Compass size={30} />
            <p>Getting your next adventure ready...</p>
          </div>
        ) : adventureError ? (
          <div className="adventure-message">
            <p>{adventureError}</p>
          </div>
        ) : adventure ? (
          <article className="featured-adventure">
            <div className="featured-image">
              <img
                src={
                  adventure.photos?.[0] ||
                  "https://erin-ijesa-cms-media-s3.s3.amazonaws.com/public/WF3-640x1024.jpeg"
                }
                alt={adventure.title}
              />
              <span className="featured-label">UPCOMING ADVENTURE</span>
            </div>
            <div className="featured-details">
              <div className="trip-location">
                <MapPin size={16} /> {adventure.destination}
              </div>
              <h3>{adventure.title}</h3>
              <p className="featured-description">{adventure.description}</p>
              <div className="featured-meta">
                <div>
                  <CalendarDays size={19} />
                  <span>
                    <small>Adventure date</small>
                    <strong>
                      {validDepartureDate
                        ? departureDate.toLocaleDateString("en-NG", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })
                        : "To be announced"}
                    </strong>
                  </span>
                </div>
                <div>
                  <Users size={19} />
                  <span>
                    <small>Available capacity</small>
                    <strong>{adventure.capacity} spaces</strong>
                  </span>
                </div>
              </div>
              <div className="featured-bottom">
                <div className="featured-price">
                  <small>YOUR SPOT</small>
                  <strong>{formattedPrice}</strong>
                  <span>per person</span>
                </div>
                {adventure.bookingOpen && countdown ? (
                  <a href="/join-adventure" className="btn-primary booking-btn">
                    Reserve your spot <ArrowUpRight size={18} />
                  </a>
                ) : (
                  <span className="booking-status">
                    {countdown
                      ? "Bookings opening soon"
                      : "Adventure in progress"}
                  </span>
                )}
              </div>
            </div>
          </article>
        ) : (
          <div className="adventure-message">
            <Camera size={34} />
            <h3>We're planning the next one.</h3>
            <p>
              Keep an eye out. Your next memory could be just around the corner.
            </p>
          </div>
        )}
      </section>

      <section className="memory-strip">
        <div>
          <span className="section-eyebrow">DON'T JUST WATCH LIFE HAPPEN</span>
          <h2>
            Go see it.
            <br />
            <em>Go feel it. Go live it.</em>
          </h2>
        </div>
        <a href="#adventure" className="btn-primary">
          Join the next adventure <ArrowRight size={18} />
        </a>
      </section>

      <SiteFooter />
    </main>
  );
}
