"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import Burst from "@/components/Burst";
import { TAGS } from "@/components/Sky";
import useMe from "@/components/useMe";
const post = (url, body) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });
function Orbit({ people }) {
  const R = 95;
  return (
    <div className="orbit">
      <div className="ring" />
      <motion.span className="pulse" animate={{ scale: [1, 2.8], opacity: [0.6, 0] }} transition={{ repeat: Infinity, duration: 2.4 }} />
      <div className="you">You</div>
      <motion.div style={{ position: "absolute", width: 0, height: 0 }} animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 50, ease: "linear" }}>
        {people.map((p, i) => {
          const a = (i / people.length) * 2 * Math.PI;
          return (<div key={p.id} style={{ position: "absolute", left: Math.cos(a) * R - 24, top: Math.sin(a) * R - 24 }}>
            <motion.div className="friend" title={p.pen} initial={{ scale: 0 }} animate={{ scale: 1, rotate: -360 }} whileHover={{ scale: 1.3 }}
              transition={{ scale: { delay: i * 0.12, type: "spring" }, rotate: { repeat: Infinity, duration: 50, ease: "linear" } }}>{p.emoji}</motion.div>
          </div>);
        })}
      </motion.div>
    </div>
  );
}
function Card({ t, reload }) {
  const [txt, setTxt] = useState(""), [err, setErr] = useState(""), [burst, setBurst] = useState(0);
  async function act(a, body) {
    const r = await post(`/api/letters/${t.id}/${a}`, body), d = await r.json().catch(() => ({}));
    if (!r.ok) return setErr(d.error || "Couldn't do that.");
    if (a === "keep") setBurst((b) => b + 1);
    setTxt(""); setErr(""); reload();
  }
  const myCount = t.msgs.filter((m) => m.mine).length;
  const tagInfo = TAGS[t.tag] || TAGS.random;
  return (
    <motion.section layout className="panel" style={{ position: "relative" }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -2 }}>
      {burst > 0 && <Burst key={burst} />}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
        <p className="sub" style={{ margin: 0 }}>{t.role === "author" ? "A letter you left" : "A letter you found"}{t.status === "open" ? " · still drifting" : ""}{t.partner ? ` · pen friends with ${t.partner.emoji} ${t.partner.pen}` : ""}</p>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {t.status !== "open" && (
            <span className="sub" style={{ fontSize: ".75rem" }}>{t.partner ? "Open chat" : `${Math.min(myCount, 3)}/3 messages`}</span>
          )}
          <span style={{ background: tagInfo[1], color: "#2b2620", fontSize: ".72rem", padding: "2px 9px", borderRadius: 999 }}>{tagInfo[0]}</span>
        </div>
      </div>
      <div className="quote">{t.body}</div>
      {t.msgs.map((m, i) => (<motion.div key={i} className={"msg" + (m.mine ? " me" : "")} initial={{ opacity: 0, x: m.mine ? 20 : -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>{m.body}</motion.div>))}
      {t.canReply && (<><textarea maxLength={280} placeholder="Write back..." value={txt} onChange={(e) => setTxt(e.target.value)} /><button className="btn" onClick={() => act("message", { body: txt })}>Send</button> </>)}
      {t.canKeep && (<motion.button className="btn ghost" whileTap={{ scale: 0.88 }} disabled={t.keepMine} onClick={() => act("keep")}>{t.keepMine ? "Waiting for them to keep you too" : "🤝 Keep each other"}</motion.button>)}
      {t.status === "open" && <button className="btn ghost" onClick={() => act("remove")}>Take it down</button>}
      {t.status === "found" && !t.canReply && t.msgs.length > 0 && <p className="sub">Waiting for their reply.</p>}
      <p className="err">{err}</p>
    </motion.section>
  );
}
export default function Mine() {
  const u = useMe(), router = useRouter();
  const [ls, setLs] = useState(null);
  const load = useCallback(() => fetch("/api/mine").then((r) => r.json()).then((d) => setLs(d.letters || [])), []);
  useEffect(() => { if (u === null) router.replace("/login"); else if (u) load(); }, [u, router, load]);
  const people = (ls || []).filter((l) => l.partner).map((l) => ({ id: l.id, ...l.partner }));
  return (
    <div className="wrap" style={{ maxWidth: 720 }}>
      <h2>My people</h2>
      <p className="sub">Everyone you've chosen to keep orbits here. Strangers stay anonymous until you both say yes.</p>
      {people.length > 0 && <Orbit people={people} />}
      {ls && !ls.length && <p className="sub">Nothing yet. <Link href="/sky"><u>Catch a letter</u></Link> or <Link href="/write"><u>write one</u></Link>.</p>}
      {(ls || []).map((t) => <Card key={t.id} t={t} reload={load} />)}
    </div>
  );
}
