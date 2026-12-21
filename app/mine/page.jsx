"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import Burst from "@/components/Burst";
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
function Card({ t, reload, focus }) {
  const [txt, setTxt] = useState(""), [err, setErr] = useState(""), [burst, setBurst] = useState(0), [busy, setBusy] = useState(false);
  const replyRef = useRef(null);
  async function act(a, body) {
    if (busy) return;
    if (a === "message" && txt.trim().length < 5) { setErr("Write at least 5 characters before sending."); replyRef.current?.focus(); return; }
    if (a === "keep" && t.keepMine) { setErr("You've already chosen to keep each other — waiting for them to keep you too."); return; }
    if (a === "keep" && !t.canKeep) { setErr("Keep unlocks after you both write back — send a reply and wait for theirs."); replyRef.current?.focus(); return; }
    setBusy(true);
    try {
      const r = await post(`/api/letters/${t.id}/${a}`, body), d = await r.json().catch(() => ({}));
      if (!r.ok) return setErr(d.error || "Couldn't do that.");
      if (a === "keep") setBurst((b) => b + 1);
      setTxt(""); setErr(""); reload();
    } catch { setErr("Couldn't do that. Please try again."); } finally { setBusy(false); }
  }
  return (
    <motion.section id={"thread-" + t.id} layout className="panel" style={{ position: "relative", outline: focus ? "2px solid var(--acc2)" : undefined }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -2 }}>
      {burst > 0 && <Burst key={burst} />}
      <p className="sub">{t.role === "author" ? "A letter you left" : "A letter you found"}{t.status === "open" ? " · still drifting" : ""}{t.partner ? ` · pen friends with ${t.partner.emoji} ${t.partner.pen}` : ""}</p>
      <div className="quote">{t.body}</div>
      {t.msgs.map((m, i) => (<motion.div key={i} className={"msg" + (m.mine ? " me" : "")} initial={{ opacity: 0, x: m.mine ? 20 : -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>{m.body}</motion.div>))}
      {t.canReply && (<><textarea ref={replyRef} maxLength={280} aria-label="Your reply" placeholder="Write back..." value={txt} onChange={(e) => { setTxt(e.target.value); if (err) setErr(""); }} /><button className="btn" disabled={busy} onClick={() => act("message", { body: txt })}>{busy ? "Sending…" : "Send"}</button> </>)}
      {t.status === "found" && (<motion.button className="btn ghost" whileTap={{ scale: 0.88 }} disabled={busy} onClick={() => act("keep")}>{t.keepMine ? "Waiting for them to keep you too" : t.canKeep ? "🤝 Keep each other" : "🤝 Keep each other (after you both write back)"}</motion.button>)}
      {t.status === "open" && <button className="btn ghost" disabled={busy} onClick={() => act("remove")}>Take it down</button>}
      {t.status === "found" && !t.canReply && t.msgs.length > 0 && (<>
        <p className="sub">Waiting for their reply.</p>
        <button className="btn ghost" onClick={() => setErr(t.keepMine || t.canKeep ? "It's their turn — you can write again as soon as they reply. Keep each other to unlock unlimited replies." : "It's their turn first. After you both write back, Keep each other unlocks unlimited replies (3 each until then).")}>Write another reply</button>
      </>)}
      <p className="err" role="alert" aria-live="polite">{err}</p>
    </motion.section>
  );
}
export default function Mine() {
  const u = useMe(), router = useRouter();
  const [ls, setLs] = useState(null), [loadErr, setLoadErr] = useState(""), [threadId, setThreadId] = useState("");
  const load = useCallback(() => fetch("/api/mine").then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || "load"); setLoadErr(""); setLs(d.letters || []); }).catch(() => setLoadErr("Couldn't load your threads. Please retry.")), []);
  useEffect(() => { setThreadId(new URLSearchParams(window.location.search).get("thread") || ""); if (u === null) router.replace("/login"); else if (u) load(); }, [u, router, load]);
  useEffect(() => { if (threadId && ls) document.getElementById("thread-" + threadId)?.scrollIntoView({ behavior: "smooth", block: "center" }); }, [threadId, ls]);
  const people = (ls || []).filter((l) => l.partner).map((l) => ({ id: l.id, ...l.partner }));
  return (
    <div className="wrap" style={{ maxWidth: 720 }}>
      <h2>My people</h2>
      <p className="sub">Everyone you've chosen to keep orbits here. Strangers stay anonymous until you both say yes.</p>
      {people.length > 0 && <Orbit people={people} />}
      {loadErr && <p className="err" role="alert">{loadErr} <button className="btn ghost sm" onClick={load}>Retry</button></p>}
      {ls === null && !loadErr && <p className="sub">Loading your threads…</p>}
      {ls && !ls.length && !loadErr && <p className="sub">Nothing yet. <Link href="/sky"><u>Catch a letter</u></Link> or <Link href="/write"><u>write one</u></Link>.</p>}
      {[...(ls || [])].sort((a, b) => (String(b.id) === threadId) - (String(a.id) === threadId)).map((t) => <Card key={t.id} t={t} reload={load} focus={String(t.id) === threadId} />)}
    </div>
  );
}
