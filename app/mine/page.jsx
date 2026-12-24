"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import Burst from "@/components/Burst";
import useMe from "@/components/useMe";
import { styleLabel } from "@/lib/onboarding";
import BlockConfirm from "@/components/BlockConfirm";
import Reactions from "@/components/Reactions";
import DailyPrompt from "@/components/DailyPrompt";
import { DASH_FILTERS, STATE_LABEL, filterCount, filterOwn, letterDate, letterState, reactionBreakdown, repliesReceived, summarize } from "@/lib/dashboard";
import { REACTIONS } from "@/lib/reactions";
import { dayKey, streakView } from "@/lib/prompt";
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
function Card({ t, reload, focus, onBlocked }) {
  const [txt, setTxt] = useState(""), [err, setErr] = useState(""), [burst, setBurst] = useState(0), [busy, setBusy] = useState(false), [blocking, setBlocking] = useState(false);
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
  async function block() {
    if (busy) return;
    setBusy(true);
    try {
      const r = await post("/api/safety", { action: "block-letter", letterId: t.id, label: t.partner?.pen || "" });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(d.error || "Couldn't block just now. Please try again."); return; }
      onBlocked?.(); reload();
    } catch { setErr("Couldn't block just now. Please try again."); } finally { setBusy(false); }
  }
  return (
    <motion.section id={"thread-" + t.id} layout className="panel" style={{ position: "relative", outline: focus ? "2px solid var(--acc2)" : undefined }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -2 }}>
      {burst > 0 && <Burst key={burst} />}
      <p className="sub">{t.role === "author" ? "A letter you left" : "A letter you found"}{t.status === "open" ? " · still drifting" : ""}{t.partner ? ` · pen friends with ${t.partner.emoji} ${t.partner.pen}` : ""}</p>
      {t.partner && (t.partner.line || t.partner.style || t.partner.interests?.length) && (
        <div className="partner-card">
          {t.partner.line && <p className="partner-line">“{t.partner.line}”</p>}
          <p className="sub partner-meta">
            {[styleLabel(t.partner.style), ...(t.partner.interests || [])].filter(Boolean).join(" · ")}
          </p>
        </div>
      )}
      <div className="quote">{t.body}</div>
      <Reactions letterId={t.id} initial={t.reactions || undefined}
        readOnly={t.role === "author"} quiet={t.role !== "author"} />
      {t.msgs.map((m, i) => (<motion.div key={i} className={"msg" + (m.mine ? " me" : "")} initial={{ opacity: 0, x: m.mine ? 20 : -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>{m.body}</motion.div>))}
      {t.canReply && (<><textarea ref={replyRef} maxLength={280} aria-label="Your reply" placeholder="Write back..." value={txt} onChange={(e) => { setTxt(e.target.value); if (err) setErr(""); }} /><button className="btn" disabled={busy} onClick={() => act("message", { body: txt })}>{busy ? "Sending…" : "Send"}</button> </>)}
      {t.status === "found" && (<motion.button className="btn ghost" whileTap={{ scale: 0.88 }} disabled={busy} onClick={() => act("keep")}>{t.keepMine ? "Waiting for them to keep you too" : t.canKeep ? "🤝 Keep each other" : "🤝 Keep each other (after you both write back)"}</motion.button>)}
      {t.status === "open" && <button className="btn ghost" disabled={busy} onClick={() => act("remove")}>Take it down</button>}
      {t.status === "found" && !t.canReply && t.msgs.length > 0 && (<>
        <p className="sub">Waiting for their reply.</p>
        <button className="btn ghost" onClick={() => setErr(t.keepMine || t.canKeep ? "It's their turn — you can write again as soon as they reply. Keep each other to unlock unlimited replies." : "It's their turn first. After you both write back, Keep each other unlocks unlimited replies (3 each until then).")}>Write another reply</button>
      </>)}
      {t.canBlock && !blocking && (
        <div className="safety-row">
          <button type="button" className="btn ghost" disabled={busy} onClick={() => { setBlocking(true); setErr(""); }}>
            Block {t.partner ? t.partner.pen : "this person"}
          </button>
        </div>
      )}
      {blocking && (
        <BlockConfirm who={t.partner ? t.partner.pen : "this person"} busy={busy} err={err}
          onCancel={() => { setBlocking(false); setErr(""); }} onConfirm={block} />
      )}
      {!blocking && <p className="err" role="alert" aria-live="polite">{err}</p>}
    </motion.section>
  );
}
const REACT_ICON = Object.fromEntries(REACTIONS.map(([k, icon, label]) => [k, { icon, label }]));
const PAGE = 10;

// My letters dashboard: real numbers only, derived from the threads the
// API returned. No views metric — views are not tracked anywhere.
function Dashboard({ ls, user, onOpen }) {
  const [filter, setFilter] = useState("all"), [shown, setShown] = useState(PAGE), [today, setToday] = useState(null);
  useEffect(() => { setToday(dayKey()); }, []);
  const sum = summarize(ls);
  const streak = today ? streakView(user?.streak, today) : null;
  const rows = filterOwn(ls, filter);
  const stats = [
    [sum.written, sum.written === 1 ? "letter written" : "letters written"],
    [sum.caught, "caught"],
    [sum.kept, "kept each other"],
    [sum.reactionsKnown ? sum.reactions : "—", "reactions received"],
    [streak ? streak.days : "—", streak?.days === 1 ? "day streak" : "day streak"],
  ];
  return (
    <section aria-label="My letters">
      <h3 className="dash-h">My letters</h3>
      {sum.written === 0 ? (
        <>
          <p className="sub">You haven't written a letter yet. Today's prompt is a gentle place to start.</p>
          <DailyPrompt user={user} />
        </>
      ) : (
        <>
          <div className="dash-stats">
            {stats.map(([n, label]) => (
              <div key={label} className="dash-stat"><b>{n}</b><span>{label}</span></div>
            ))}
          </div>
          {!sum.reactionsKnown && <p className="sub small">Reaction counts aren't switched on yet, so that number is blank for now.</p>}
          {streak && <p className="sub small dash-streak">{streak.todayDone ? "🔥" : "🌱"} {streak.line}</p>}
          <div className="chips" role="group" aria-label="Filter my letters">
            {DASH_FILTERS.map(([key, label]) => (
              <button key={key} type="button" className={"chip" + (filter === key ? " on" : "")} aria-pressed={filter === key}
                onClick={() => { setFilter(key); setShown(PAGE); }}>
                <span>{label} · {filterCount(ls, key)}</span>
              </button>
            ))}
          </div>
          {rows.length === 0 && <p className="sub">No letters here yet. <Link href="/write"><u>Write one</u></Link> and it will drift from here.</p>}
          <div className="dash-list">
            {rows.slice(0, shown).map((t) => {
              const state = letterState(t), rx = reactionBreakdown(t), replies = repliesReceived(t), date = letterDate(t.at);
              return (
                <button key={t.id} type="button" className="dash-row" onClick={() => onOpen(t.id)}
                  aria-label={`Open your ${t.tag} letter, ${STATE_LABEL[state].toLowerCase()}`}>
                  <span className="dash-row-top">
                    <span className="dash-mood">{t.tag}</span>
                    {t.promptDay && <span className="dash-badge">✉️ Prompt</span>}
                    {t.gold && <span className="dash-badge gold">Gold</span>}
                    <span className={"dash-state " + state}>{STATE_LABEL[state]}</span>
                    {date && <span className="dash-date">{date}</span>}
                  </span>
                  <span className="dash-body">{t.body}</span>
                  <span className="dash-meta">
                    {replies > 0 && <span>{replies} {replies === 1 ? "reply" : "replies"}</span>}
                    {rx && rx.map(([k, n]) => (
                      <span key={k} aria-label={`${REACT_ICON[k].label}: ${n}`}>{REACT_ICON[k].icon} {n}</span>
                    ))}
                    {replies === 0 && (!rx || rx.length === 0) && <span>{state === "drifting" ? "Waiting in the sky" : "No replies yet"}</span>}
                  </span>
                </button>
              );
            })}
          </div>
          {rows.length > shown && (
            <button type="button" className="btn ghost sm" onClick={() => setShown((n) => n + PAGE)}>
              Show more letters ({rows.length - shown} more)
            </button>
          )}
        </>
      )}
    </section>
  );
}

export default function Mine() {
  const u = useMe(), router = useRouter();
  const [ls, setLs] = useState(null), [loadErr, setLoadErr] = useState(""), [threadId, setThreadId] = useState(""), [note, setNote] = useState("");
  const load = useCallback(() => fetch("/api/mine").then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || "load"); setLoadErr(""); setLs(d.letters || []); }).catch(() => setLoadErr("Couldn't load your threads. Please retry.")), []);
  useEffect(() => { setThreadId(new URLSearchParams(window.location.search).get("thread") || ""); if (u === null) router.replace("/login"); else if (u) load(); }, [u, router, load]);
  useEffect(() => { if (threadId && ls) document.getElementById("thread-" + threadId)?.scrollIntoView({ behavior: "smooth", block: "center" }); }, [threadId, ls]);
  useEffect(() => { // refresh on return, so counts never sit stale
    const onFocus = () => { if (u) load(); };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [u, load]);
  const openThread = (id) => {
    setThreadId(String(id));
    requestAnimationFrame(() => document.getElementById("thread-" + id)?.scrollIntoView({ behavior: "smooth", block: "center" }));
  };
  const people = (ls || []).filter((l) => l.partner).map((l) => ({ id: l.id, ...l.partner }));
  return (
    <div className="wrap" style={{ maxWidth: 720 }}>
      <h2>My people</h2>
      <p className="sub">Everyone you've chosen to keep orbits here. Strangers stay anonymous until you both say yes.</p>
      {note && <p className="toast" role="status">{note}</p>}
      {loadErr && <p className="err" role="alert">{loadErr} <button className="btn ghost sm" onClick={load}>Retry</button></p>}
      {ls === null && !loadErr && (
        <div aria-busy="true" aria-label="Loading your letters">
          <div className="dash-stats">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="skeleton dash-skel" />)}</div>
          <span className="skeleton dash-skel-row" /><span className="skeleton dash-skel-row" />
        </div>
      )}
      {ls && <Dashboard ls={ls} user={u} onOpen={openThread} />}
      {ls && !ls.length && !loadErr && <p className="sub">Or <Link href="/sky"><u>catch a letter</u></Link> someone else left drifting.</p>}
      {people.length > 0 && <Orbit people={people} />}
      {[...(ls || [])].sort((a, b) => (String(b.id) === threadId) - (String(a.id) === threadId)).map((t) => <Card key={t.id} t={t} reload={load} focus={String(t.id) === threadId} onBlocked={() => setNote("Blocked. This thread is closed — undo anytime in Settings → Safety.")} />)}
    </div>
  );
}
