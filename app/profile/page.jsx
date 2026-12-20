"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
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
    <div className="wrap"><div className="panel" style={{ maxWidth: 440, margin: "40px auto" }}>
      <h2>Log in to see your profile</h2>
      <Link className="btn" href="/login">Log in</Link>
    </div></div>
  );
  const all = ls || [];
  const left = all.filter((l) => l.role === "author"), found = all.filter((l) => l.role === "finder");
  const friends = all.filter((l) => l.partner);
  const list = tab === "left" ? left : tab === "found" ? found : friends;
  return (
    <div className="wrap">
      <motion.section className="prof-hero" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
        <motion.div className="prof-av" whileHover={{ rotate: [0, -8, 8, 0] }} transition={{ duration: 0.6 }}>{u.emoji}</motion.div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <span className="eyebrow">{u.verified ? "✓ Verified" : "Email not verified yet"}</span>
          <h1>{u.pen}</h1>
          <p className="sub">Your letters on the wall stay anonymous. Your pen name shows only to friends you keep.</p>
        </div>
        <div className="row" style={{ marginTop: 0 }}>
          <Link className="btn" href="/settings">⚙ Settings</Link>
          <Link className="btn ghost" href="/post-office">Post Office</Link>
        </div>
      </motion.section>

      <div className="prof-stats">
        <div className="prof-stat"><b>{left.length}</b><span>Letters left</span></div>
        <div className="prof-stat"><b>{found.length}</b><span>Letters found</span></div>
        <div className="prof-stat"><b>{friends.length}</b><span>Kept friends</span></div>
        <div className="prof-stat"><b>{pts ? pts.points : "·"}</b><span>◎ Stamps</span></div>
        <div className="prof-stat gold"><b>{pts ? pts.gold : "·"}</b><span>✦ Gold</span></div>
      </div>

      <div className="chips">
        {[["left", "Letters I left"], ["found", "Letters I found"], ["friends", "Kept friends"]].map(([k, l]) => (
          <button key={k} className={"chip" + (tab === k ? " on" : "")} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {ls === null && <p className="sub">Loading…</p>}
      {ls && !list.length && <div className="panel sub">Nothing here yet. <Link href="/sky"><u>Catch a letter</u></Link> or <Link href="/write"><u>write one</u></Link>.</div>}
      {list.map((l) => (
        <motion.section key={l.id} className="panel" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="quote">{l.body}</div>
          <p className="sub">
            {l.role === "author" ? "You left this" : "You found this"} · {l.status === "kept" ? "kept" : l.status === "found" ? "in conversation" : "still drifting"}
            {l.partner ? ` · pen friends with ${l.partner.emoji} ${l.partner.pen}` : ""}
          </p>
        </motion.section>
      ))}
    </div>
  );
}
