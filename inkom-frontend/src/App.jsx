import { useState } from "react";
import heroImg from "./assets/hero.png";
import reactLogo from "./assets/react.svg";
import viteLogo from "./assets/vite.svg";
import "./App.css";
import Home from "./homepage";
import JoinAdventure from "./JoinAdventure";
import AboutUs from "./AboutUs";
import Admin from "./Admin";
import PaymentCallback from "./PaymentCallback";
import { BrowserRouter, Routes, Route } from "react-router-dom";

function App() {
  const [count, setCount] = useState(0);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/join-adventure" element={<JoinAdventure />} />
        <Route path="/about-us" element={<AboutUs />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/payment-callback" element={<PaymentCallback />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
