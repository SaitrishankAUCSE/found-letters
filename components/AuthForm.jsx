"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { refreshMe } from "./useMe";
const EMOJI = ["🦊", "🐙", "🌵", "🪁", "🍋", "🦉", "🌙", "🐝"];
export default function AuthForm({ mode }) {
  const su = mode === "signup", router = useRouter();
  const [f, setF] = useState({ email: "", password: "", pen: "", emoji: EMOJI[0] });
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function go(e) {
    e.preventDefault(); setBusy(true); setErr("");
    const r = await fetch("/api/auth/" + mode, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    const d = await r.json().catch(() => ({}));
    if (r.ok) { refreshMe(); router.push(d.needsOnboarding ? "/onboarding" : "/sky"); } else { setErr(d.error || "Something went wrong."); setBusy(false); }
  }
  async function goGoogle() {
    setBusy(true); setErr("");
    const r = await fetch("/api/auth/google", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) { refreshMe(); router.push(d.needsOnboarding ? "/onboarding" : "/sky"); } else { setErr(d.error || "Couldn't sign in with Google."); setBusy(false); }
  }
  return (
    <div className="wrap">
      <motion.form className="panel" style={{ maxWidth: 440, margin: "30px auto" }} onSubmit={go} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
        <h2>{su ? "Create your account" : "Welcome back"}</h2>
        <p className="sub">{su ? "Your pen name only appears once you and someone else choose to keep each other." : "Log in to find and answer letters."}</p>
        {su && <input placeholder="Pen name (3 to 16 letters or numbers)" maxLength={16} value={f.pen} onChange={set("pen")} />}
        <input type="email" placeholder="Email" value={f.email} onChange={set("email")} />
        <input type="password" placeholder="Password (8+ characters)" value={f.password} onChange={set("password")} />
        {su && <div className="emojis">{EMOJI.map((e) => (
          <button type="button" key={e} className={"emoji" + (f.emoji === e ? " on" : "")} onClick={() => setF({ ...f, emoji: e })}>{e}</button>))}</div>}
        <p className="err">{err}</p>
        <button className="btn" disabled={busy}>{su ? "Sign up" : "Log in"}</button>
        <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "14px 0", color: "var(--mut)", fontSize: ".85rem" }}>
          <span style={{ flex: 1, height: 1, background: "var(--line)" }} />or<span style={{ flex: 1, height: 1, background: "var(--line)" }} />
        </div>
        <button type="button" className="btn ghost" style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }} disabled={busy} onClick={goGoogle}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/>
            <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/>
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
          </svg>
          <span>Continue with Google</span>
        </button>
        {!su && <p className="sub"><Link href="/forgot">Forgot your password?</Link></p>}
        <p className="sub">{su ? <>Already have an account? <Link href="/login">Log in</Link></> : <>New here? <Link href="/signup">Sign up</Link></>}</p>
      </motion.form>
    </div>
  );
}
