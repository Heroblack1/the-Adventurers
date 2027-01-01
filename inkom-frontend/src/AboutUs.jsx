import React from "react";
import {
  ArrowRight,
  Compass,
  Camera,
  MapPin,
  Heart,
  Mountain,
  Users,
  Globe,
  BookOpen,
  Play,
} from "lucide-react";
import "./AboutUs.css";
import SiteNavbar from "./SiteNavbar";
import SiteFooter from "./SiteFooter";
import adventurersLogo from "./assets/The Adventurers Mountain Logo.png";
import frnk from "./assets/frnkconero.jpeg";
import herodv from "./assets/herodventure.png";
import tbit from "./assets/Black-and-White Profile Portrait (1).png";
const objectives = [
  {
    icon: Compass,
    title: "Explore Nigeria",
    text: "Discover beautiful destinations, hidden gems, cultural landmarks and tourist attractions across Nigeria.",
  },
  {
    icon: Camera,
    title: "Document the Experience",
    text: "Visit destinations and capture their beauty through photography, videos, travel stories and creative content.",
  },
  {
    icon: Globe,
    title: "Promote Local Tourism",
    text: "Share our discoveries online to inspire more people to explore Nigeria and appreciate its tourism potential.",
  },
  {
    icon: Heart,
    title: "Build a Community",
    text: "Bring people together through organised adventures, shared experiences and meaningful connections.",
  },
];

const facilitators = [
  {
    name: "Frank Danjuma",
    role: "Adventure Coordinator",
    image: frnk,
    info: "Meet Frank Danjuma, AKA Frankconero, professional wanderer and part-time party starter. The open road is his playground, fun is his compass, and a good little celebration after the adventure is non-negotiable. Wherever there's a landmark to conquer, Frank is already there, waiting with a smile.",
  },
  {
    name: "Tabita Nwajunna-Okodike",
    role: "Travel & Experience Lead",
    image: tbit,
    info: "lorem ipsum",
  },
  {
    name: "Hero Danjuma",
    role: "IT & Technology Lead ",
    image: herodv,
    info: "Hero Danjuma is the tech mind behind The Adventurers Club's digital experience. Passionate about technology and innovation, he builds the platforms that connect people to unforgettable adventures. His goal? Making exploration smarter, easier, and more exciting!",
  },
];

export default function AboutUs() {
  return (
    <main className="about-page">
      {/* NAVIGATION */}
      <SiteNavbar />

      {/* HERO */}
      <section className="about-hero">
        <div className="about-hero-overlay"></div>

        <div className="about-hero-content">
          <span className="about-eyebrow">WHO WE ARE</span>
          <h1>There's more to Nigeria than meets the eye.</h1>
          <p>
            We are a community of explorers, storytellers and adventure
            enthusiasts on a mission to discover and showcase the beauty of
            Nigeria.
          </p>
          <a href="#our-story" className="about-hero-button">
            Discover Our Story <ArrowRight size={18} />
          </a>
        </div>

        <div className="about-hero-caption">
          <MapPin size={16} /> Exploring Nigeria, one destination at a time.
        </div>
      </section>

      {/* OUR STORY */}
      <section className="about-story" id="our-story">
        <div className="about-story-image">
          <img
            src="https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=1100&q=85"
            alt="Beautiful natural landscape"
          />
          <div className="story-image-tag">
            <Compass size={20} />
            <span>DISCOVER. EXPLORE. EXPERIENCE.</span>
          </div>
        </div>

        <div className="about-story-content">
          <span className="about-eyebrow">OUR STORY</span>
          <h2>We believe every destination has a story worth telling.</h2>

          <p>
            The Adventurers Club was created from a simple idea: Nigeria has
            incredible places, cultures, landscapes and experiences waiting to
            be discovered.
          </p>

          <p>
            Our goal is to take people beyond their everyday routines and
            introduce them to the beauty of travelling, exploring and
            experiencing new places. We organise adventures to tourist
            attractions and interesting destinations across Nigeria, bringing
            people together to experience them.
          </p>

          <p>
            But our journey does not end when a trip is over. We document our
            adventures through photographs, videos and stories, sharing them
            online to inspire others, promote local tourism and give more
            visibility to the destinations we visit.
          </p>

          <a href="/join-adventure" className="about-text-link">
            Come explore with us <ArrowRight size={17} />
          </a>
        </div>
      </section>

      {/* MISSION */}
      <section className="about-mission">
        <div className="mission-inner">
          <span className="about-eyebrow">OUR MISSION</span>
          <h2>
            To make exploring Nigeria an experience everyone can
            <em> be part of.</em>
          </h2>
          <p>
            We want to inspire discovery, encourage local tourism, celebrate
            Nigeria's attractions and create experiences that bring people
            closer to the places around them.
          </p>
        </div>
      </section>

      {/* OBJECTIVES */}
      <section className="about-objectives">
        <div className="objectives-heading">
          <span className="about-eyebrow">WHAT DRIVES US</span>
          <h2>Our objectives</h2>
          <p>
            More than organising trips, we want to create a lasting impact on
            how people discover and appreciate Nigeria.
          </p>
        </div>

        <div className="objectives-grid">
          {objectives.map((item, index) => {
            const Icon = item.icon;

            return (
              <article className="objective-card" key={item.title}>
                <span className="objective-number">0{index + 1}</span>
                <div className="objective-icon">
                  <Icon size={25} />
                </div>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* HOW WE DO IT */}
      <section className="about-process">
        <div className="process-heading">
          <span className="about-eyebrow">THE ADVENTURERS APPROACH</span>
          <h2>From discovery to storytelling.</h2>
          <p>
            Every adventure is an opportunity to explore a destination and share
            its story with the world.
          </p>
        </div>

        <div className="process-grid">
          <div className="process-item">
            <span className="process-icon">
              <MapPin />
            </span>
            <span className="process-step">STEP 01</span>
            <h3>Discover</h3>
            <p>
              We research interesting tourist attractions, natural wonders and
              cultural destinations across Nigeria.
            </p>
          </div>

          <div className="process-item">
            <span className="process-icon">
              <Users />
            </span>
            <span className="process-step">STEP 02</span>
            <h3>Explore</h3>
            <p>
              We organise trips and bring people together to experience these
              destinations in person.
            </p>
          </div>

          <div className="process-item">
            <span className="process-icon">
              <Camera />
            </span>
            <span className="process-step">STEP 03</span>
            <h3>Document</h3>
            <p>
              We capture the scenery, activities, culture and memorable moments
              through photos and videos.
            </p>
          </div>

          <div className="process-item">
            <span className="process-icon">
              <Play />
            </span>
            <span className="process-step">STEP 04</span>
            <h3>Share</h3>
            <p>
              We publish our content online to showcase destinations and inspire
              others to start exploring.
            </p>
          </div>
        </div>
      </section>

      {/* FACILITATORS */}
      <section className="facilitators-section">
        <div className="facilitators-heading">
          <span className="about-eyebrow">
            THE PEOPLE BEHIND THE ADVENTURES
          </span>
          <h2>Meet our facilitators.</h2>
          <p>
            The people helping to turn every adventure into an unforgettable
            experience.
          </p>
        </div>

        <div className="facilitators-grid">
          {facilitators.map((person, index) => (
            <article className="facilitator-card" key={person.name}>
              <div className="facilitator-image">
                <img src={person.image} alt={person.name} />
                <span>0{index + 1}</span>
              </div>

              <div className="facilitator-info">
                <span>{person.role}</span>
                <h3>{person.name}</h3>
                <p>{person.info}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="about-cta">
        <span className="about-eyebrow">YOUR NEXT STORY STARTS HERE</span>
        <h2>
          Don't just hear about Nigeria.
          <br />
          Experience it.
        </h2>
        <p>
          Join a growing community of explorers and discover the amazing places
          waiting for you.
        </p>
        <a href="/join-adventure">
          Join the Next Adventure <ArrowRight size={18} />
        </a>
      </section>

      {/* FOOTER */}
      <SiteFooter />
    </main>
  );
}
