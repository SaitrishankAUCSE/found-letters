"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import useMe, { refreshMe } from "@/components/useMe";
import { getPrefs, setPrefs } from "@/components/prefs";
import { EMOJI } from "@/lib/rules";
const post = (url, body) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) })
  .then(async (r) => ({ ok: r.ok, data: await r.json().catch(() => ({})) }));
function Section({ title, children }) {
  return (<motion.section className="panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}><h2>{title}</h2>{children}</motion.section>);
}
function Row({ label, hint, children }) {
  return (<div className="set-row"><div><b>{label}</b>{hint && <div className="sub small">{hint}</div>}</div><div>{children}</div></div>);
}
function Toggle({ on, onChange, label }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className="toggle" onClick={() => onChange(!on)} />;
}
export default function Settings() {
  const u = useMe(), router = useRouter();
  const [prefs, setP] = useState({ calm: false, large: false, compact: false });
  const [msg, setMsg] = useState(""), [err, setErr] = useState("");
  const [resetEmail, setResetEmail] = useState(""), [confirm, setConfirm] = useState("");
  useEffect(() => { setP(getPrefs()); }, []);
  useEffect(() => { if (u === null) router.replace("/login"); }, [u, router]);
  const ok = (t) => { setMsg(t); setErr(""); };
  const fail = (t) => { setErr(t); setMsg(""); };
  const setPref = (k, v) => { const n = { ...prefs, [k]: v }; setP(n); setPrefs(n); };
  const pickIcon = async (e) => {
    const r = await post("/api/auth/profile", { emoji: e });
    if (r.ok) { refreshMe(); ok("Icon updated."); } else fail(r.data.error || "Couldn't update your icon.");
  };
  const sendReset = async () => {
    const r = await post("/api/auth/forgot", { email: resetEmail });
    if (r.ok) ok("If that email has an account, a reset link is on its way."); else fail(r.data.error || "Something went wrong.");
  };
  const resend = async () => { await post("/api/auth/resend"); ok("Verification email sent. Check your inbox."); };
  const exportData = async () => {
    const [a, b] = await Promise.all([fetch("/api/mine").then((r) => r.json()), fetch("/api/post-office").then((r) => r.json())]);
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), pen: u.pen, stamps: b, letters: a.letters || [] }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob), el = document.createElement("a");
    el.href = url; el.download = "found-letters-export.json"; document.body.appendChild(el); el.click(); el.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000); ok("Your export was downloaded.");
  };
  const logout = async () => { await post("/api/auth/logout"); refreshMe(); router.push("/"); };
  const del = async () => {
    const r = await post("/api/auth/delete");
    if (r.ok) { refreshMe(); router.push("/"); } else fail(r.data.error || "Couldn't delete your account.");
  };
  if (u === undefined || u === null) return null;
  return (
    <div className="wrap set-wrap">
      <div className="set-head">
        <div><span className="eyebrow">Settings</span><h1>Make it yours</h1></div>
        <Link className="btn ghost sm" href="/profile">← Back to profile</Link>
      </div>
      {msg && <p className="po-note good-note">{msg}</p>}
      {err && <p className="err">{err}</p>}

      <Section title="Account">
        <Row label="Pen name" hint="Shown only to friends you keep. It can't be changed yet."><span className="pill-static">{u.pen}</span></Row>
        <Row label="Email" hint={u.verified ? "Verified ✓" : "Not verified yet. Verify to write and reply."}>
          {!u.verified && <button className="btn sm ghost" onClick={resend}>Resend email</button>}
        </Row>
        <Row label="Password" hint="We'll email you a reset link.">
          <div className="inline"><input type="email" placeholder="Your email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} /><button className="btn sm" onClick={sendReset}>Send link</button></div>
        </Row>
      </Section>

      <Section title="Profile icon">
        <p className="sub">Pick the face friends see next to your pen name.</p>
        <div className="avatars">
          {EMOJI.map((e) => (
            <motion.button key={e} type="button" whileTap={{ scale: 0.85 }} whileHover={{ scale: 1.1 }}
              className={"av-pick" + (u.emoji === e ? " on" : "")} onClick={() => pickIcon(e)} aria-label={"Use icon " + e}>{e}</motion.button>
          ))}
        </div>
      </Section>

      <Section title="Comfort & display">
        <Row label="Calm motion" hint="Turns off floating and sparkle animations."><Toggle label="Calm motion" on={prefs.calm} onChange={(v) => setPref("calm", v)} /></Row>
        <Row label="Larger text" hint="Makes reading easier on small screens."><Toggle label="Larger text" on={prefs.large} onChange={(v) => setPref("large", v)} /></Row>
        <Row label="Compact sky" hint="Shorter sky board, so more of the page fits."><Toggle label="Compact sky" on={prefs.compact} onChange={(v) => setPref("compact", v)} /></Row>
      </Section>

      <Section title="Your data">
        <Row label="Download a copy" hint="Your letters, messages and Stamps as a JSON file."><button className="btn sm ghost" onClick={exportData}>Export</button></Row>
        <Row label="Privacy and terms" hint="How we handle your information."><span className="inline"><Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link></span></Row>
      </Section>

      <Section title="Session">
        <Row label="Log out" hint="You can log back in any time."><button className="btn sm ghost" onClick={logout}>Log out</button></Row>
      </Section>

      <Section title="Danger zone">
        <p className="sub">This deletes your account, your unclaimed letters and your messages. It can't be undone. Type DELETE to confirm.</p>
        <div className="inline"><input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="DELETE" /><button className="btn danger sm" disabled={confirm !== "DELETE"} onClick={del}>Delete account</button></div>
      </Section>
    </div>
  );
}
