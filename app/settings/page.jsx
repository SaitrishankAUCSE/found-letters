"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import useMe, { refreshMe } from "@/components/useMe";
import Link from "next/link";
export default function Settings() {
  const u = useMe(), router = useRouter();
  const [note, setNote] = useState(""), [confirm, setConfirm] = useState("");
  useEffect(() => { if (u === null) router.replace("/login"); }, [u, router]);
  const resend = async () => { await fetch("/api/auth/resend", { method: "POST" }); setNote("Verification email sent. Check your inbox."); };
  const logout = async () => { await fetch("/api/auth/logout", { method: "POST" }); refreshMe(); router.push("/"); };
  const del = async () => { await fetch("/api/auth/delete", { method: "POST" }); refreshMe(); router.push("/"); };
  if (!u) return null;
  return (
    <div className="wrap" style={{ maxWidth: 560 }}>
      <h2>Settings</h2>
      <div className="panel"><p><b>{u.emoji} {u.pen}</b>{u.age ? ` · ${u.age}` : ""}{u.gender && u.gender !== "Prefer not to say" ? ` · ${u.gender}` : ""}</p>
        {u.vibe && <p className="sub" style={{ fontStyle: "italic" }}>"{u.vibe}"</p>}
        <p style={{ marginBottom: 14 }}><Link className="btn ghost" href="/onboarding">Edit personalization</Link></p>
        {u.verified ? <p className="sub">✅ Email verified</p> : (<><div className="warn">Your email isn't verified yet.</div><button className="btn ghost" onClick={resend}>Resend verification email</button><p className="sub">{note}</p></>)}
      </div>
      <div className="panel"><h2>Session</h2>
        <p className="sub">Sign out of your account on this device.</p>
        <button className="btn ghost" onClick={logout}>Log out</button>
      </div>
      <div className="panel"><h2>Delete account</h2>
        <p className="sub">This removes your account, letters and messages for good. Type DELETE to confirm.</p>
        <input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="DELETE" />
        <button className="btn" disabled={confirm !== "DELETE"} onClick={del}>Delete my account</button></div>
    </div>
  );
}
