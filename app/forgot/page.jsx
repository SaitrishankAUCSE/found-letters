"use client";
import { useRef, useState } from "react";
import Link from "next/link";
export default function Forgot() {
  const emailRef = useRef(null);
  const [email, setEmail] = useState(""), [done, setDone] = useState(false), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  async function go(e) {
    e.preventDefault(); if (busy) return; if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setErr("Enter a valid email address."); emailRef.current?.focus(); return; } setErr(""); setBusy(true);
    try { const r = await fetch("/api/auth/forgot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      if (r.ok) setDone(true); else setErr((await r.json().catch(() => ({}))).error || "Something went wrong."); }
    catch { setErr("Network problem. Check your connection and try again."); } finally { setBusy(false); }
  }
  return (
    <div className="wrap"><form className="panel" style={{ maxWidth: 440, margin: "30px auto" }} onSubmit={go}>
      <h2>Reset your password</h2>
      {done ? <p className="sub">If that email has an account, a reset link is on its way. Use it soon; links expire.</p> : (<>
        <p className="sub">Enter your email and we'll send you a link.</p>
        <input ref={emailRef} type="email" placeholder="Email" value={email} onChange={(e) => { setEmail(e.target.value); if (err) setErr(""); }} /><p className="err" role="alert">{err}</p>
        <button className="btn" disabled={busy}>{busy ? "Sending…" : "Send link"}</button></>)}
      <p className="sub"><Link href="/login">Back to log in</Link></p>
    </form></div>
  );
}
