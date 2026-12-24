"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useMe, { refreshMe } from "@/components/useMe";
import { getPrefs, setPrefs } from "@/components/prefs";
import { EMOJI } from "@/lib/rules";
import { NOTIF_CATEGORIES, cleanNotifyPrefs } from "@/lib/notifications";
import { cleanSafetyPrefs, blockedLabel } from "@/lib/safety";
import { relativeTime } from "@/lib/notifications";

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
  const [notifyPrefs, setNotifyPrefs] = useState(null);
  const [safety, setSafety] = useState(null), [safetyData, setSafetyData] = useState(null), [safetyErr, setSafetyErr] = useState("");
  const [msg, setMsg] = useState(""), [err, setErr] = useState("");
  const [resetEmail, setResetEmail] = useState(""), [confirm, setConfirm] = useState(""), [deleting, setDeleting] = useState(false);
  const confirmRef = useRef(null);

  useEffect(() => { setP(getPrefs()); }, []);
  useEffect(() => { if (u) { setNotifyPrefs(cleanNotifyPrefs(u.notifyPrefs)); setSafety(cleanSafetyPrefs(u.safety)); } }, [u]);
  const loadSafety = async () => {
    try {
      const r = await fetch("/api/safety"), d = await r.json().catch(() => ({}));
      if (!r.ok) { setSafetyErr(d.error || "Couldn't load your blocked list."); return; }
      setSafetyErr(""); setSafetyData(d);
    } catch { setSafetyErr("Couldn't load your blocked list. Check your connection."); }
  };
  useEffect(() => { if (u) loadSafety(); }, [u]); // eslint-disable-line
  useEffect(() => { if (u === null) router.replace("/login"); }, [u, router]);

  const ok = (t) => { setMsg(t); setErr(""); };
  const fail = (t) => { setErr(t); setMsg(""); };
  const setPref = (k, v) => { const n = { ...prefs, [k]: v }; setP(n); setPrefs(n); };

  const setNotify = async (k, v) => {
    const prev = notifyPrefs, next = { ...cleanNotifyPrefs(prev), [k]: v };
    setNotifyPrefs(next);
    const r = await post("/api/auth/notify-prefs", next);
    if (r.ok) { refreshMe(); ok("Notification settings saved."); }
    else { setNotifyPrefs(prev); fail(r.data.error || "Couldn't save notification settings."); }
  };
  const setVerifiedOnly = async (v) => {
    const prev = safety, next = { verifiedOnly: v };
    setSafety(next);
    const r = await post("/api/auth/safety-prefs", next);
    if (r.ok) { refreshMe(); ok(v ? "Only verified emails can reply to new letters you write." : "Any signed-in member can reply to new letters you write."); }
    else { setSafety(prev); fail(r.data.error || "Couldn't save safety settings."); }
  };
  const unblock = async (kind, id) => {
    const r = await post("/api/safety", { action: kind, id });
    if (r.ok) { ok("Unblocked. They can find your letters again."); loadSafety(); }
    else fail(r.data.error || "Couldn't unblock just now. Please try again.");
  };
  const unhideAll = async () => {
    const r = await post("/api/safety", { action: "unhide-all" });
    if (r.ok) { ok("Hidden letters can drift back into your sky."); loadSafety(); }
    else fail(r.data.error || "Couldn't do that just now. Please try again.");
  };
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

      <Section title="Notifications" description="Choose what lands in your bell. Switched-off kinds are hidden from the count and list.">
        {NOTIF_CATEGORIES.map(([key, label, hint]) => (
          <Row key={key} label={label} hint={hint}>
            <Toggle label={label} on={!!(notifyPrefs && notifyPrefs[key])} onChange={(v) => setNotify(key, v)} />
          </Row>
        ))}
      </Section>

      <Section title="Safety" description="You stay anonymous until you both choose to keep each other. Never share your real name, phone, email, address or money details in a letter or chat.">
        <Row label="Verified replies only" hint="Only members with a verified email can catch and reply to new letters you write. Letters already in the sky keep the setting they were written with.">
          <Toggle label="Only verified emails can reply to my letters" on={!!(safety && safety.verifiedOnly)} onChange={setVerifiedOnly} />
        </Row>
        <Row label="Blocked people" hint="Blocking hides their letters from your sky, closes the thread, and stops catches, replies and messages. They are not told.">
          {safetyErr
            ? <span className="sub">{safetyErr} <button type="button" className="btn sm ghost" onClick={loadSafety}>Retry</button></span>
            : !safetyData
              ? <span className="sub">Loading…</span>
              : !(safetyData.blocks.length + safetyData.friendBlocks.length)
                ? <span className="sub">Nobody blocked. Block from a letter, a thread, or friend chat if someone makes you uncomfortable.</span>
                : (
                  <div className="blocked-list">
                    {safetyData.blocks.map((b) => (
                      <div key={b.id} className="blocked-row">
                        <span>{blockedLabel(b)}<small>Blocked {relativeTime(b.at)}</small></span>
                        <button type="button" className="btn sm ghost" onClick={() => unblock("unblock", b.id)}>Unblock</button>
                      </div>
                    ))}
                    {safetyData.friendBlocks.map((b) => (
                      <div key={b.id} className="blocked-row">
                        <span>{blockedLabel(b)}<small>Blocked friend · {relativeTime(b.at)}</small></span>
                        <button type="button" className="btn sm ghost" onClick={() => unblock("unblock-friend", b.id)}>Unblock</button>
                      </div>
                    ))}
                  </div>
                )}
        </Row>
        <Row label="Hidden letters" hint="Letters you hid or reported stay out of your sky.">
          {safetyData && safetyData.hides.length
            ? <span className="inline"><span className="sub">{safetyData.hides.length} hidden</span><button type="button" className="btn sm ghost" onClick={unhideAll}>Show them again</button></span>
            : <span className="sub">None hidden.</span>}
        </Row>
        <Row label="Reporting" hint="Report from any letter. It disappears from your sky at once, and three reports hide a letter for everyone. The writer is not told who reported.">
          <Link className="pro-link" href="/how">How safety works</Link>
        </Row>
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
