import React from "react";
import { Link } from "react-router-dom";
import { Mail, Phone, MapPin, ArrowUpRight, Compass } from "lucide-react";

import { FaInstagram, FaYoutube, FaTiktok, FaFacebookF } from "react-icons/fa";

import "./SiteLayout.css";

import adventurersLogo from "./assets/The Adventurers Mountain Logo.png";
export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div className="footer-brand">
          <Link to="/" className="brand">
            <img
              src={adventurersLogo}
              alt="The Adventurers Club"
              className="brand-logo"
            />
          </Link>

          <p>
            Discover incredible places across Nigeria, meet amazing people, and
            create memories worth keeping.
          </p>

          <div className="footer-socials">
            <a
              href="https://instagram.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
            >
              <FaInstagram />
            </a>
            <a
              href="https://youtube.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="YouTube"
            >
              <FaYoutube />
            </a>
            <a
              href="https://tiktok.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="TikTok"
            >
              <FaTiktok />
            </a>
            <a
              href="https://facebook.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook"
            >
              <FaFacebookF />
            </a>
          </div>
        </div>

        <div className="footer-column">
          <h4>Explore</h4>
          <Link to="/#mission">Our Mission</Link>
          <Link to="/join-adventure">Next Adventure</Link>
          <Link to="/#destinations">Destinations</Link>
          <Link to="/about-us">About Us</Link>
        </div>

        <div className="footer-column">
          <h4>Get in touch</h4>

          <a href="mailto:hello@theadventurersclub.com">
            <Mail size={16} />
            hello@theadventurersclub.com
          </a>

          <a href="tel:+2340000000000">
            <Phone size={16} />
            +234 XXX XXX XXXX
          </a>

          <span>
            <MapPin size={16} />
            Nigeria
          </span>

          <Link to="/join-adventure" className="footer-contact-link">
            Join an Adventure <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>

      <div className="footer-highlight">
        <Compass size={22} />
        <p>There's a whole lot of Nigeria waiting to be explored.</p>
        <Link to="/join-adventure">
          Find your next adventure <ArrowUpRight size={16} />
        </Link>
      </div>

      <div className="footer-bottom">
        <p>
          © {new Date().getFullYear()} The Adventurers Club. All rights
          reserved.
        </p>
        <p>Made for those who love to explore.</p>
      </div>
    </footer>
  );
}
