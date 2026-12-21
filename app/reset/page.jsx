"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
export default function Reset() {
  const passwordRef = useRef(null);
  const [token, setToken] = useState(""), [password, setPassword] = useState(""), [done, setDone] = useState(false), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { setToken(new URLSearchParams(location.search || location.hash.split("?")[1] || "").get("token") || new URLSearchParams(location.search).get("oobCode") || ""); }, []);
  async function go(e) {
    e.preventDefault(); if (busy) return; setErr("");
    if (!token) { setErr("This reset link is missing its code. Request a new one from Forgot password."); return; }
    if (password.length < 8) { setErr("Password needs at least 8 characters."); passwordRef.current?.focus(); return; }
    setBusy(true);
    try { const r = await fetch("/api/auth/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password }) });
      if (r.ok) setDone(true); else setErr((await r.json().catch(() => ({}))).error || "Something went wrong."); }
    catch { setErr("Network problem. Check your connection and try again."); } finally { setBusy(false); }
  }
  return (
    <div className="wrap"><form className="panel" style={{ maxWidth: 440, margin: "30px auto" }} onSubmit={go}>
      <h2>Choose a new password</h2>
      {done ? <p className="sub">Password updated. <Link href="/login"><u>Log in</u></Link></p> : (<>
        <input ref={passwordRef} type="password" placeholder="New password (8+ characters)" value={password} onChange={(e) => { setPassword(e.target.value); if (err) setErr(""); }} /><p className="err" role="alert">{err}</p>
        <button className="btn" disabled={busy}>{busy ? "Updating…" : "Update password"}</button></>)}
    </form></div>
  );
}
