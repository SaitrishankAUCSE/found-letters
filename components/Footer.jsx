"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import useMe from "./useMe";
const WORD = "found letters".split("");
const MOODS = ["kind", "funny", "random", "advice", "lonely"];
export default function Footer() {
  const path = usePathname(), u = useMe();
  // Login and sign-up stay focused: no footer there.
  if (path === "/login" || path === "/signup") return null;
  const wordmark = (
    <div className="wordmark" aria-hidden>
      {WORD.map((c, i) => (<span key={i} className={"bob" + (c === " " ? " sp" : "")} style={{ "--i": i }}>{c === " " ? "\u00a0" : c}</span>))}
    </div>
  );
  // Logged-in users see only the minimal "found letters" wordmark.
  if (u) {
    return (
      <footer className="foot foot-min">
        <div className="wrap">{wordmark}</div>
      </footer>
    );
  }
  const top = () => window.scrollTo({ top: 0, behavior: "smooth" });
  return (
    <footer className="foot">
      <div className="marq foot-marq"><div>
        {[...MOODS, ...MOODS, ...MOODS].map((m, i) => (<span key={i} className={"mood m-" + m}>{m}</span>))}
      </div></div>
      <div className="wrap foot-in">
        <div className="foot-top">
          <div className="postcard">
            <span className="stamp-box">✦</span>
            <h3>Got something small and true?</h3>
            <p className="sub">Send it into the sky. Someone out there may be looking for exactly that.</p>
            <Link className="btn" href="/write">Write a letter →</Link>
          </div>
          <div className="foot-cols">
            <div><h4>Explore</h4><Link href="/sky">The sky</Link><Link href="/post-office">Post Office</Link><Link href="/write">Write</Link></div>
            <div><h4>Community</h4><Link href="/how">How it works</Link><Link href="/mine">My people</Link><Link href="/profile">Profile</Link></div>
            <div><h4>Account</h4><Link href="/settings">Settings</Link><Link href="/login">Log in</Link><Link href="/signup">Sign up</Link></div>
            <div><h4>Legal</h4><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div>
          </div>
        </div>
        {wordmark}
        <div className="foot-bottom">
          <span>© {new Date().getFullYear()} Found Letters · made with paper and patience</span>
          <button className="totop" onClick={top}>Back to top ↑</button>
        </div>
      </div>
    </footer>
  );
}
