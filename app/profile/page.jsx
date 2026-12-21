"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import useMe from "@/components/useMe";
import usePoints from "@/components/usePoints";

export default function Profile() {
  const u = useMe(), pts = usePoints(!!u);
  const [ls, setLs] = useState(null), [tab, setTab] = useState("left");

  useEffect(() => {
    if (!u) return;
    fetch("/api/mine").then((r) => (r.ok ? r.json() : null)).then((d) => d && setLs(d.letters || []));
  }, [u]);

  if (u === undefined) return null;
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
          </div>
        </div>
        <div className="pro-actions">
          <Link className="btn ghost sm" href="/post-office">Post Office</Link>
          <Link className="btn sm" href="/settings">Account settings</Link>
        </div>
      </header>

      <section className="pro-metrics" aria-label="Account summary">
        <div className="pro-metric"><span>Letters written</span><b>{left.length}</b></div>
        <div className="pro-metric"><span>Letters found</span><b>{found.length}</b></div>
        <div className="pro-metric"><span>Kept friends</span><b>{friends.length}</b></div>
        <div className="pro-metric"><span>Stamps</span><b>{pts ? pts.points : "—"}</b></div>
        <div className="pro-metric gold"><span>Gold Stamps</span><b>{pts ? pts.gold : "—"}</b></div>
      </section>

      <section className="pro-card">
        <div className="pro-tabs" role="tablist" aria-label="Profile activity">
          {[["left", "Written", left.length], ["found", "Found", found.length], ["friends", "Kept friends", friends.length]].map(([k, label, count]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} className={"pro-tab" + (tab === k ? " on" : "")} onClick={() => setTab(k)}>
              {label} <span className="pro-count">{count}</span>
            </button>
          ))}
        </div>

        <div className="pro-list">
          {ls === null && <p className="sub small pro-pad">Loading activity…</p>}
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
