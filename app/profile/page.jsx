"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import useMe, { refreshMe } from "@/components/useMe";
import Onboarding, { saveOnboarding } from "@/components/Onboarding";
import { MOOD_LABELS, styleLabel, hereForLabel } from "@/lib/onboarding";
import usePoints from "@/components/usePoints";

export default function Profile() {
  const u = useMe(), pts = usePoints(!!u);
  const [ls, setLs] = useState(null), [tab, setTab] = useState("left"), [vnote, setVnote] = useState(""), [editingOb, setEditingOb] = useState(false), [obNote, setObNote] = useState("");
  const resend = async () => { setVnote("Sending…"); try { const r = await fetch("/api/auth/resend", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }); const d = await r.json().catch(() => ({})); setVnote(r.ok ? "Verification email sent — check your inbox (and spam), then tap the link." : d.error || "Couldn't send it. Please try again."); } catch { setVnote("Couldn't send it. Check your connection and try again."); } };

  useEffect(() => {
    if (!u) return;
    fetch("/api/mine").then((r) => (r.ok ? r.json() : null)).then((d) => d && setLs(d.letters || []));
  }, [u]);

  if (u === undefined) return <div className="wrap pro-wrap" aria-busy="true" aria-label="Loading profile"><div className="skeleton skeleton-block" style={{height:120,borderRadius:18}} /><div className="skeleton skeleton-block" style={{marginTop:14,borderRadius:14}} /></div>;
  if (u === null) return (
    <div className="wrap"><div className="panel pro-gate">
      <h2>Sign in to view your profile</h2>
      <p className="sub">Review your letters, connections, and Stamp balance.</p>
      <Link className="btn" href="/login">Log in</Link>
    </div></div>
  );

  const all = ls || [];
  const left = all.filter((l) => l.role === "author"), found = all.filter((l) => l.role === "finder");
  const friends = all.filter((l) => l.partner);
  const list = tab === "left" ? left : tab === "found" ? found : friends;

  return (
    <div className="wrap pro-wrap">
      <header className="pro-head">
        <div className="pro-id">
          <div className="pro-av" aria-hidden="true">{u.emoji}</div>
          <div>
            <div className="pro-meta">
              <span className={"pro-badge" + (u.verified ? " ok" : "")}>{u.verified ? "Verified account" : "Unverified email"}</span>
            </div>
            <h1 className="pro-title">{u.pen}</h1>
            <p className="pro-sub">Your letters remain anonymous until both people choose to keep each other.</p>
            {!u.verified && <p className="pro-sub">Your email isn&apos;t verified yet — verifying protects account recovery if you forget your password. <button type="button" className="btn sm ghost" onClick={resend}>Resend verification email</button></p>}
            {vnote && <p className="pro-sub" role="status" aria-live="polite">{vnote}</p>}
          </div>
        </div>
        <div className="pro-actions">
          <Link className="btn ghost sm" href="/post-office">Post Office</Link>
          <Link className="btn sm" href="/settings">Account settings</Link>
        </div>
      </header>

      <section className="pro-metrics" aria-label="Account summary">
        <div className="pro-metric"><span>Letters written</span><b>{ls === null ? "…" : left.length}</b></div>
        <div className="pro-metric"><span>Letters found</span><b>{ls === null ? "…" : found.length}</b></div>
        <div className="pro-metric"><span>Kept friends</span><b>{ls === null ? "…" : friends.length}</b></div>
        <div className="pro-metric"><span>Stamps</span><b>{pts ? pts.points : "—"}</b></div>
        <div className="pro-metric gold"><span>Gold Stamps</span><b>{pts ? pts.gold : "—"}</b></div>
      </section>

      <section className="pro-card" aria-label="About you">
        <div className="pro-sec-head">
          <h2>About you</h2>
          <span className="pro-sec-desc">Private. Your moods tune which letters glow; interests, style and your one line are shown only to people you keep.</span>
        </div>
        <div className="pro-sec-body ob-profile">
          {editingOb ? (
            <Onboarding initial={u.onboarding} finishLabel="Save answers" skipLabel="Cancel" onSkip={() => setEditingOb(false)}
              onSave={async (answers) => { await saveOnboarding(answers); refreshMe(); setEditingOb(false); setObNote("Saved. Your sky will use these answers."); }} />
          ) : (<>
            {u.onboarding?.done ? (
              <dl className="ob-summary">
                {!!u.onboarding.hereFor?.length && <div><dt>Here for</dt><dd>{u.onboarding.hereFor.map(hereForLabel).join(", ")}</dd></div>}
                {!!u.onboarding.moods?.length && <div><dt>Moods</dt><dd>{u.onboarding.moods.map((m) => MOOD_LABELS[m] || m).join(", ")}</dd></div>}
                {!!u.onboarding.interests?.length && <div><dt>Interests</dt><dd>{u.onboarding.interests.join(", ")}</dd></div>}
                {u.onboarding.style && <div><dt>Style</dt><dd>{styleLabel(u.onboarding.style)}</dd></div>}
                {u.onboarding.line && <div><dt>One line</dt><dd>“{u.onboarding.line}”</dd></div>}
              </dl>
            ) : <p className="sub">Not answered yet — five quick questions make the sky feel like yours.</p>}
            {obNote && <p className="pro-sub" role="status">{obNote}</p>}
            <div className="row">
              <button type="button" className="btn sm" onClick={() => { setObNote(""); setEditingOb(true); }}>{u.onboarding?.done ? "Edit answers" : "Answer the questions"}</button>
            </div>
          </>)}
        </div>
      </section>

      <section className="pro-card">
        <div className="pro-tabs" role="tablist" aria-label="Profile activity">
          {[["left", "Written", left.length], ["found", "Found", found.length], ["friends", "Kept friends", friends.length]].map(([k, label, count]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} className={"pro-tab" + (tab === k ? " on" : "")} onClick={() => setTab(k)}>
              {label} <span className="pro-count">{ls === null ? "…" : count}</span>
            </button>
          ))}
        </div>

        <div className="pro-list">
          {ls === null && <div className="pro-pad" aria-busy="true" aria-label="Loading activity"><div className="skeleton skeleton-block" style={{borderRadius:12}} /></div>}
          {ls && !list.length && (
            <div className="pro-empty">
              <p className="sub">No entries in this section yet.</p>
              <div className="row" style={{ justifyContent: "center" }}>
                <Link className="btn ghost sm" href="/sky">Browse sky</Link>
                <Link className="btn sm" href="/write">Write a letter</Link>
              </div>
            </div>
          )}
          {list.map((l) => (
            <article key={l.id} className="pro-row">
              <div className="pro-row-body">
                <p className="pro-quote">{l.body}</p>
                <div className="pro-row-meta">
                  <span className="pro-tag">{l.tag}</span>
                  <span>{l.role === "author" ? "Author" : "Finder"}</span>
                  <span>{l.status === "kept" ? "Kept connection" : l.status === "found" ? "Active thread" : "Open in sky"}</span>
                  {l.partner && <span className="pro-partner">{l.partner.emoji} {l.partner.pen}</span>}
                </div>
              </div>
              <Link className="btn ghost sm" href={l.status === "open" ? "/sky" : "/mine?thread=" + encodeURIComponent(l.id)}>{l.status === "open" ? "View" : "Open"}</Link>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
