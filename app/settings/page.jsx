"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useMe, { refreshMe } from "@/components/useMe";
import { getPrefs, setPrefs } from "@/components/prefs";
import { EMOJI } from "@/lib/rules";

const post = (url, body) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) })
  .then(async (r) => ({ ok: r.ok, data: await r.json().catch(() => ({})) }));

function Section({ title, description, children, danger }) {
  return (
    <section className={"pro-card pro-sec" + (danger ? " pro-danger" : "")}>
      <div className="pro-sec-head">
        <h2>{title}</h2>
        {description && <p className="pro-sec-desc">{description}</p>}
      </div>
      <div className="pro-sec-body">{children}</div>
    </section>
  );
}

function Row({ label, hint, children }) {
  return (
    <div className="pro-set-row">
      <div className="pro-set-label">
        <strong>{label}</strong>
        {hint && <span className="pro-sec-desc">{hint}</span>}
      </div>
      <div className="pro-set-ctrl">{children}</div>
    </div>
  );
}

function Toggle({ on, onChange, label }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className="toggle" onClick={() => onChange(!on)} />;
}

export default function Settings() {
  const u = useMe(), router = useRouter();
  const [prefs, setP] = useState({ calm: false, large: false, compact: false });
  const [msg, setMsg] = useState(""), [err, setErr] = useState("");
  const [resetEmail, setResetEmail] = useState(""), [confirm, setConfirm] = useState(""), [deleting, setDeleting] = useState(false);
  const confirmRef = useRef(null);

  useEffect(() => { setP(getPrefs()); }, []);
  useEffect(() => { if (u === null) router.replace("/login"); }, [u, router]);

  const ok = (t) => { setMsg(t); setErr(""); };
  const fail = (t) => { setErr(t); setMsg(""); };
  const setPref = (k, v) => { const n = { ...prefs, [k]: v }; setP(n); setPrefs(n); };

  const pickIcon = async (e) => {
    const r = await post("/api/auth/profile", { emoji: e });
    if (r.ok) { refreshMe(); ok("Profile icon updated."); } else fail(r.data.error || "Couldn't update your icon.");
  };
  const sendReset = async () => {
    const r = await post("/api/auth/forgot", { email: resetEmail });
    if (r.ok) ok("If that email has an account, a reset link is on its way."); else fail(r.data.error || "Something went wrong.");
  };
  const resend = async () => { const r = await post("/api/auth/resend"); if (r.ok) ok("Verification email sent. Check your inbox."); else fail(r.data.error || "Couldn't send the verification email."); };
  const exportData = async () => {
    const [a, b] = await Promise.all([fetch("/api/mine").then((r) => r.json()), fetch("/api/post-office").then((r) => r.json())]);
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), pen: u.pen, stamps: b, letters: a.letters || [] }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob), el = document.createElement("a");
    el.href = url; el.download = "found-letters-export.json"; document.body.appendChild(el); el.click(); el.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000); ok("Your data export has been downloaded.");
  };
  const logout = async () => { const r = await post("/api/auth/logout"); if (!r.ok) { fail(r.data.error || "Couldn't log out. Please try again."); return; } refreshMe(); router.push("/"); };
  const del = async () => {
    if (deleting) return;
    if (confirm !== "DELETE") { fail("Type DELETE in uppercase in the box, then tap Delete account."); confirmRef.current?.focus(); return; }
    setDeleting(true);
    try {
      const r = await post("/api/auth/delete");
      if (r.ok) { refreshMe(); router.push("/"); } else fail(r.data.error || "Couldn't delete your account.");
    } finally { setDeleting(false); }
  };

  if (u === undefined || u === null) return (<div className="wrap" aria-busy="true" aria-label="Loading settings"><div className="panel skeleton skeleton-block" /></div>);

  return (
    <div className="wrap pro-wrap pro-narrow">
      <header className="pro-head">
        <div>
          <div className="pro-meta"><Link className="pro-back" href="/profile">← Profile</Link></div>
          <h1 className="pro-title">Account settings</h1>
          <p className="pro-sub">Manage your account identity, display preferences, data export, and session.</p>
        </div>
      </header>

      {msg && <div className="pro-alert ok" role="status">{msg}</div>}
      {err && <div className="pro-alert err" role="alert">{err}</div>}

      <Section title="Identity & security" description="Details visible only to you and accepted connections.">
        <Row label="Pen name" hint="Shown only to friends you keep."><span className="pro-mono">{u.pen}</span></Row>
        <Row label="Email status" hint={u.verified ? "Your email address is verified." : "Verify your email to help protect account recovery."}>
          {u.verified ? <span className="pro-badge ok">Verified</span> : <button className="btn sm ghost" onClick={resend}>Send verification</button>}
        </Row>
        <Row label="Password reset" hint="We will send a secure reset link to your email.">
          <div className="inline">
            <input type="email" aria-label="Account email for reset link" placeholder="you@example.com" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} />
            <button className="btn sm ghost" onClick={sendReset}>Send link</button>
          </div>
        </Row>
      </Section>

      <Section title="Profile icon" description="Select the icon shown beside your pen name to friends.">
        <div className="pro-avatars">
          {EMOJI.map((e) => (
            <button key={e} type="button" className={"pro-av-opt" + (u.emoji === e ? " on" : "")} onClick={() => pickIcon(e)} aria-label={"Use icon " + e} aria-pressed={u.emoji === e}>{e}</button>
          ))}
        </div>
      </Section>

      <Section title="Display & accessibility" description="Saved locally on this browser.">
        <Row label="Calm motion" hint="Disable floating, parallax, and shimmer animations."><Toggle label="Calm motion" on={prefs.calm} onChange={(v) => setPref("calm", v)} /></Row>
        <Row label="Larger text" hint="Increase base font size for readability."><Toggle label="Larger text" on={prefs.large} onChange={(v) => setPref("large", v)} /></Row>
        <Row label="Compact sky" hint="Use a shorter sky board height on smaller viewports."><Toggle label="Compact sky" on={prefs.compact} onChange={(v) => setPref("compact", v)} /></Row>
      </Section>

      <Section title="Data & session" description="Export your data or sign out of this device.">
        <Row label="Export account data" hint="Download letters, threads, and Stamp balances as JSON."><button className="btn sm ghost" onClick={exportData}>Download JSON</button></Row>
        <Row label="Policies" hint="Review how Found Letters protects your information.">
          <span className="inline"><Link className="pro-link" href="/privacy">Privacy</Link><span className="sub">·</span><Link className="pro-link" href="/terms">Terms</Link></span>
        </Row>
        <Row label="Sign out" hint="End your active session on this browser."><button className="btn sm ghost" onClick={logout}>Log out</button></Row>
      </Section>

      <Section title="Delete account" description="Removes your profile, pen name, friendships, and unclaimed letters. Sent thread messages stay visible to recipients. This action cannot be undone." danger>
        <Row label="Confirm deletion" hint="Type DELETE in uppercase to confirm removal.">
          <div className="inline">
            <input ref={confirmRef} aria-label="Type DELETE to confirm account deletion" value={confirm} onChange={(e) => { setConfirm(e.target.value); if (err) setErr(""); }} placeholder="DELETE" />
            <button className="btn danger sm" disabled={deleting} onClick={del}>{deleting ? "Deleting…" : "Delete account"}</button>
          </div>
        </Row>
      </Section>
    </div>
  );
}
