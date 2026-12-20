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
    if (r.ok) { refreshMe(); router.push("/sky"); } else { setErr(d.error || "Something went wrong."); setBusy(false); }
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
        {!su && <p className="sub"><Link href="/forgot">Forgot your password?</Link></p>}
        <p className="sub">{su ? <>Already have an account? <Link href="/login">Log in</Link></> : <>New here? <Link href="/signup">Sign up</Link></>}</p>
      </motion.form>
    </div>
  );
}
