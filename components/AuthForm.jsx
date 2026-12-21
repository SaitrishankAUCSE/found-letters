"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useAnimation } from "framer-motion";
import useMe, { refreshMe } from "./useMe";
import { EMOJI } from "../lib/rules"; // one icon list, shared with the backend validation
const ART = [
  { t: "I found a single red glove on the bridge. I hope it's a pair.", c: "#dff3e4", x: "7%", y: "9%", r: -6, d: 6 },
  { t: "Your neighbor's cat has simply chosen you.", c: "#fff7c2", x: "50%", y: "5%", r: 5, d: 7 },
  { t: "If it's Monday, you're doing better than you think.", c: "#efe1fb", x: "12%", y: "50%", r: 3, d: 8 },
  { t: "It's quiet tonight. Hello from the other side.", c: "#ffe1d6", x: "54%", y: "52%", r: -4, d: 6.5 },
];
const LEVELS = ["Too short", "Weak", "Okay", "Good", "Strong"];
function strength(p) {
  if (p.length < 8) return { lvl: 1, label: "Too short" };
  let s = 1;
  if (p.length >= 12) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return { lvl: Math.min(s, 4), label: LEVELS[Math.min(s, 4)] };
}
function Field({ id, label, type = "text", value, onChange, autoComplete, maxLength, right }) {
  return (
    <div className="fld">
      <input id={id} name={id} type={type} value={value} onChange={onChange} placeholder=" " autoComplete={autoComplete} maxLength={maxLength} />
      <label htmlFor={id}>{label}</label>
      {right}
    </div>
  );
}
export default function AuthForm({ mode }) {
  const su = mode === "signup", router = useRouter(), u = useMe();
  const [f, setF] = useState({ email: "", password: "", pen: "", emoji: EMOJI[0] });
  const [show, setShow] = useState(false), [err, setErr] = useState(""), [busy, setBusy] = useState(false), [done, setDone] = useState(false), [ageOk, setAgeOk] = useState(false);
  const ctl = useAnimation();
  useEffect(() => { if (u) router.replace("/sky"); }, [u, router]);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); if (err) setErr(""); };
  const st = strength(f.password);
  async function go(e) {
    e.preventDefault();
    if (busy) return;
    const bad = su && f.pen.trim().length < 3 ? ["pen", "Choose a pen name with at least 3 characters."]
      : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()) ? ["email", "Enter a valid email address."]
      : su && f.password.length < 8 ? ["password", "Password needs at least 8 characters."]
      : !f.password ? ["password", "Enter your password."]
      : su && !ageOk ? [null, "Please confirm you are 16 or older and agree to the Terms and Privacy Policy."] : null;
    if (bad) { setErr(bad[1]); if (bad[0]) document.getElementById(bad[0])?.focus(); return; }
    setBusy(true); setErr("");
    let r, d;
    try { r = await fetch("/api/auth/" + mode, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) }); d = await r.json().catch(() => ({})); }
    catch { setErr("Network problem. Check your connection and try again."); setBusy(false); return; }
    if (r.ok) {
      setDone(true); refreshMe();
      setTimeout(() => router.push("/sky"), 650);
    } else {
      setErr(d.error || "Something went wrong.");
      setBusy(false);
      ctl.start({ x: [0, -10, 10, -8, 8, -4, 4, 0], transition: { duration: 0.45 } });
    }
  }
  if (u === undefined || u) return <div className="auth-wrap" aria-busy="true" aria-label={u ? "Taking you to the sky" : "Loading"}><div className="auth-skeleton skeleton" /></div>;
  return (
    <div className="auth-wrap">
      <motion.aside className="auth-art" aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.28 }}>
        <div className="auth-glow" />
        {ART.map((a, i) => (
          <motion.div key={i} className="auth-paper" style={{ background: a.c, left: a.x, top: a.y }}
            initial={{ opacity: 0, y: 40, rotate: 0 }} animate={{ opacity: 1, y: [0, -12, 0], rotate: [a.r, -a.r, a.r] }}
            transition={{ opacity: { delay: i * 0.04, duration: 0.24 }, y: { repeat: Infinity, duration: a.d, ease: "easeInOut" }, rotate: { repeat: Infinity, duration: a.d * 1.2, ease: "easeInOut" } }}>
            {a.t}
          </motion.div>
        ))}
        <div className="auth-copy">
          <span className="eyebrow">Found Letters</span>
          <h2>Find people by what they write.</h2>
          <p>No photos. No profiles to scroll. Just words, and the people who answer them.</p>
        </div>
      </motion.aside>

      <motion.div className="auth-card-wrap" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: "easeOut" }}>
        <motion.form className="auth-card" onSubmit={go} animate={ctl} noValidate>
          <div className="auth-tabs" role="tablist">
            {[["/login", "Log in", !su], ["/signup", "Sign up", su]].map(([href, label, on]) => (
              <Link key={href} href={href} role="tab" aria-selected={on} className={"auth-tab" + (on ? " on" : "")}>
                {on && <motion.span layoutId="authpill" className="auth-pill" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <span className="auth-tab-l">{label}</span>
              </Link>
            ))}
          </div>

          <h2 className="auth-h">{su ? "Create your account" : "Welcome back"}</h2>
          <p className="sub auth-s">{su ? "Your pen name appears only when you choose to keep someone." : "Log in to find, answer and keep letters."}</p>

          {su && (<>
            <Field id="pen" label="Pen name" value={f.pen} onChange={set("pen")} maxLength={16} autoComplete="nickname" />
            <div className="fld-hint">{f.pen.length}/16 · letters, numbers, underscore</div>
          </>)}
          <Field id="email" label="Email" type="email" value={f.email} onChange={set("email")} autoComplete="email" />
          <Field id="password" label={su ? "Password (8+ characters)" : "Password"} type={show ? "text" : "password"} value={f.password} onChange={set("password")}
            autoComplete={su ? "new-password" : "current-password"}
            right={<button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? "Hide" : "Show"}</button>} />

          {su && f.password && (
            <div className="strength-wrap">
              <div className="strength">{[1, 2, 3, 4].map((n) => (
                <motion.i key={n} animate={{ background: n <= st.lvl ? (st.lvl <= 1 ? "#e5584a" : st.lvl === 2 ? "#e6a23c" : "#2f9e5e") : "#ece8e2" }} />
              ))}</div>
              <span className="sub small">{st.label}</span>
            </div>
          )}

          {su && (<>
            <p className="sub small auth-pick-l">Pick your icon</p>
            <div className="avatars">
              {EMOJI.map((e) => (
                <motion.button key={e} type="button" whileHover={{ scale: 1.12, rotate: -4 }} whileTap={{ scale: 0.85 }}
                  className={"av-pick" + (f.emoji === e ? " on" : "")} onClick={() => setF({ ...f, emoji: e })} aria-label={"Icon " + e}>{e}</motion.button>
              ))}
            </div>
          </>)}

          {!su && <p className="auth-forgot"><Link href="/forgot">Forgot your password?</Link></p>}

          <AnimatePresence>
            {err && (<motion.p key={err} className="auth-err" role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{err}</motion.p>)}
          </AnimatePresence>

          <motion.button type="submit" className="btn auth-btn" disabled={busy} whileTap={{ scale: 0.97 }}>
            {busy ? <span className="spin" aria-label="Working" /> : su ? "Create my account" : "Log in"}
          </motion.button>

          {su && <label className="sub small auth-legal" style={{ display: "flex", gap: 8, alignItems: "flex-start", cursor: "pointer" }}>
            <input type="checkbox" checked={ageOk} onChange={(e) => setAgeOk(e.target.checked)} />
            <span>I am 16 or older and agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</span>
          </label>}
          <p className="auth-switch">{su ? <>Already have an account? <Link href="/login">Log in</Link></> : <>New here? <Link href="/signup">Create an account</Link></>}</p>

          <AnimatePresence>
            {done && (
              <motion.div className="auth-done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <motion.div className="auth-env" initial={{ scale: 0.4, rotate: -20 }} animate={{ scale: 1, rotate: 0, y: [0, -14, 0] }}
                  transition={{ scale: { type: "spring", stiffness: 260 }, y: { repeat: Infinity, duration: 1.2 } }}>✉️</motion.div>
                <h3>Welcome to the sky</h3>
                <p className="sub">Taking you there…</p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.form>
      </motion.div>
    </div>
  );
}
