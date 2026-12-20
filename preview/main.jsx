import "./mockApi";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "../app/globals.css";
import Providers from "../components/Providers";
import Nav from "../components/Nav";
import Footer from "../components/Footer";
import Template from "../app/template";
import NotFound from "../app/not-found";
import Home from "../app/page";
import SkyPage from "../app/sky/page";
import Write from "../app/write/page";
import Mine from "../app/mine/page";
import Login from "../app/login/page";
import Signup from "../app/signup/page";
import Forgot from "../app/forgot/page";
import Reset from "../app/reset/page";
import Verify from "../app/verify/page";
import Settings from "../app/settings/page";
import How from "../app/how/page";
import Privacy from "../app/privacy/page";
import Terms from "../app/terms/page";
import PostOffice from "../app/post-office/page";
import Profile from "../app/profile/page";
import Friends from "../app/friends/page";
const R = { "/": Home, "/sky": SkyPage, "/write": Write, "/mine": Mine, "/login": Login, "/signup": Signup, "/forgot": Forgot, "/reset": Reset, "/verify": Verify, "/settings": Settings, "/how": How, "/privacy": Privacy, "/terms": Terms, "/post-office": PostOffice, "/profile": Profile, "/friends": Friends };
const cur = () => location.hash.slice(1) || "/";
function App() {
  const [p, setP] = useState(cur());
  useEffect(() => { const f = () => { setP(cur()); window.scrollTo(0, 0); }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  const C = R[p.split("?")[0]] || NotFound;
  return (
    <Providers>
      <div className="previewbar">Interactive preview. Data lives in this tab and resets on reload. Log in with <b>demo@demo.com</b> / <b>demo1234</b>, or sign up. Try the Profile, Settings and Post Office pages.</div>
      <Nav /><Template key={p.split("?")[0]}><C /></Template><Footer />
    </Providers>
  );
}
createRoot(document.getElementById("root")).render(<App />);
