import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Menu, X, ArrowUpRight } from "lucide-react";
import "./SiteLayout.css";

import adventurersLogo from "./assets/The Adventurers Mountain Logo.png";

export default function SiteNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [visible, setVisible] = useState(true);
  const lastScrollY = useRef(0);

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY < 80) {
        setVisible(true);
      } else if (currentScrollY > lastScrollY.current + 5) {
        setVisible(false);
        setMenuOpen(false);
      } else if (currentScrollY < lastScrollY.current - 5) {
        setVisible(true);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <header
      className={`site-header ${visible ? "header-visible" : "header-hidden"}`}
    >
      <Link to="/" className="brand" onClick={closeMenu}>
        <img
          src={adventurersLogo}
          alt="The Adventurers Club"
          className="brand-logo"
        />
      </Link>

      <button
        className="mobile-menu-btn"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle navigation"
        aria-expanded={menuOpen}
      >
        {menuOpen ? <X /> : <Menu />}
      </button>

      <nav className={`main-nav ${menuOpen ? "nav-open" : ""}`}>
        <Link to="/about-us" onClick={closeMenu}>
          About Us
        </Link>

        <Link to="/join-adventure" onClick={closeMenu}>
          Next Adventure
        </Link>

        <Link to="/#adventure" className="nav-cta" onClick={closeMenu}>
          Come Explore <ArrowUpRight size={16} />
        </Link>
      </nav>
    </header>
  );
}
