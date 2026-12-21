"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import useMe from "@/components/useMe";
import { refreshPoints } from "@/components/usePoints";
import Burst from "@/components/Burst";

const call = async (url, body) => {
  const r = await fetch(url, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined);
  return { ok: r.ok, data: await r.json().catch(() => ({})) };
};
const today = () => new Date().toISOString().slice(0, 10);
const AMOUNT = { guess: 5, match: 5, six: 4 };
const GAMES = ["guess", "match", "six"];
const GUESS = [
  { text: "Your neighbor's cat is not lost. It has simply chosen you.", mood: "funny" },
  { text: "If you're reading this on a Monday, you're doing better than you think.", mood: "advice" },
  { text: "It's quiet tonight. If you're up late too, hello from the other side of the screen.", mood: "lonely" },
];
const MOODS = [["kind", "Kind"], ["funny", "Funny"], ["random", "Random"], ["advice", "Advice"], ["lonely", "Lonely"]];
const SYMBOLS = ["🦊", "🌙", "🪁", "🦉", "🌵", "✉️"];
const TABS = [["guess", "Guess the mood"], ["match", "Match the stamp"], ["six", "Six-word story"], ["shop", "Gold shop"]];

function GuessGame({ done, onWin }) {
  const [i, setI] = useState(0), [score, setScore] = useState(0), [pick, setPick] = useState(null), [end, setEnd] = useState(false), [won, setWon] = useState(false), [note, setNote] = useState("");
  const choose = (m) => {
    if (end) { setNote("This round is finished — tap Try again to play another."); return; }
    if (pick) { setNote("One mood per letter — the next letter is coming up."); return; }
    setNote(""); setPick(m);
    const s = score + (m === GUESS[i].mood ? 1 : 0);
    setScore(s);
    setTimeout(() => {
      setPick(null);
      if (i === GUESS.length - 1) { setEnd(true); if (s === GUESS.length && !won) { setWon(true); onWin(); } }
      else setI(i + 1);
    }, 650);
  };
  if (end) return (
    <div>
      <h3>You got {score} of {GUESS.length}</h3>
      <p className="sub">{score === GUESS.length ? (done ? "Already earned today. Come back tomorrow." : "Perfect. Stamps added.") : "Get all three right to earn 5 Stamps."}</p>
      {score < GUESS.length && <button className="btn sm" onClick={() => { setI(0); setScore(0); setEnd(false); }}>Try again</button>}
    </div>
  );
  return (
    <div>
      <p className="sub">Letter {i + 1} of {GUESS.length}. Which mood fits?</p>
      <motion.div key={i} className="quote big-q" initial={{ opacity: 0, rotate: -1, y: 6 }} animate={{ opacity: 1, rotate: 0, y: 0 }} transition={{ duration: 0.22, ease: "easeOut" }}>{GUESS[i].text}</motion.div>
      <div className="chips">{MOODS.map(([k, l]) => (
        <motion.button key={k} type="button" className={"chip" + (pick === k ? (k === GUESS[i].mood ? " guess-right" : " guess-wrong") : pick && k === GUESS[i].mood ? " guess-right" : "")} whileTap={{ scale: 0.92 }} onClick={() => choose(k)}>{l}</motion.button>
      ))}</div>
      <p className={"guess-feedback" + (pick ? (pick === GUESS[i].mood ? " good" : " bad") : "")} role="status">{note || (pick ? (pick === GUESS[i].mood ? "✓ Right mood" : `Not quite — that one is ${MOODS.find(([k]) => k === GUESS[i].mood)[1]}`) : "\u00a0")}</p>
    </div>
  );
}

function MatchGame({ done, onWin }) {
  const [deck] = useState(() => [...SYMBOLS, ...SYMBOLS].map((v, id) => ({ id, v })).sort(() => Math.random() - 0.5));
  const [open, setOpen] = useState([]), [found, setFound] = useState([]), [won, setWon] = useState(false);
  const flip = (c) => {
    if (open.length === 2 || open.includes(c.id) || found.includes(c.id)) return;
    const next = [...open, c.id];
    setOpen(next);
    if (next.length === 2) {
      const [a, b] = next.map((id) => deck.find((x) => x.id === id));
      setTimeout(() => {
        if (a.v === b.v) { const f = [...found, a.id, b.id]; setFound(f); if (f.length === deck.length && !won) { setWon(true); onWin(); } }
        setOpen([]);
      }, 650);
    }
  };
  return (
    <div>
      <p className="sub">Find all six pairs. No timer. {found.length / 2} of 6 found{done ? " · already earned today" : ""}.</p>
      <div className="mem">{deck.map((c) => {
        const show = open.includes(c.id) || found.includes(c.id);
        return (
          <button key={c.id} type="button" className={"mcard" + (show ? " open" : "") + (found.includes(c.id) ? " ok" : "")} onClick={() => flip(c)} aria-label="card">
            <span className="in">
              <span className="f">✉</span>
              <span className="b">{c.v}</span>
            </span>
          </button>
        );
      })}</div>
    </div>
  );
}

function SixGame({ done, onWin }) {
  const [t, setT] = useState(""), [err, setErr] = useState(""), [sent, setSent] = useState(false);
  const storyRef = useRef(null);
  const words = t.trim() ? t.trim().split(/\s+/).length : 0;
  const submit = () => {
    if (sent || done) { setErr("You already earned today's Six-word story Stamps — come back tomorrow."); return; }
    if (words !== 6) { setErr(words < 6 ? `Your story has ${words} of 6 words — add ${6 - words} more.` : `Your story has ${words} words — trim ${words - 6} to make exactly six.`); storyRef.current?.focus(); return; }
    setSent(true); setErr(""); onWin();
  };
  return (
    <div>
      <p className="sub">Write a complete story in exactly six words. Only the word count is checked. Your story is not posted.</p>
      <textarea ref={storyRef} maxLength={200} value={t} onChange={(e) => { setT(e.target.value); if (err) setErr(""); }} placeholder="The last letter arrived before the sender was born." />
      <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <span className={"sub" + (words === 6 ? " good" : "")}>{words}/6 words</span>
        <button className="btn sm" onClick={submit}>{done || sent ? "Earned today" : "Submit for 4 Stamps"}</button>
      </div>
      <p className="err">{err}</p>
    </div>
  );
}

function Stat({ label, value, icon, gold }) {
  return <div className={"po-stat" + (gold ? " gold" : "")}><span>{icon} {label}</span><b>{value}</b></div>;
}

export default function PostOffice() {
  const u = useMe();
  const [st, setSt] = useState(null), [tab, setTab] = useState("guess"), [note, setNote] = useState(""), [burst, setBurst] = useState(0), [mine, setMine] = useState([]), [busy, setBusy] = useState("");
  const load = () => call("/api/post-office").then(({ ok, data }) => ok && setSt(data));
  const loadMine = () => call("/api/mine").then(({ ok, data }) => ok && setMine((data.letters || []).filter((l) => l.role === "author" && l.status === "open")));
  useEffect(() => { if (u) { load(); loadMine(); } }, [u]); // eslint-disable-line
  const done = (g) => {
    const v = st?.awards?.[g];
    if (!v) return false;
    if (typeof v === "string") return v.slice(0, 10) === today();
    const ms = typeof v.toMillis === "function" ? v.toMillis() : v.seconds ? v.seconds * 1000 : v._seconds ? v._seconds * 1000 : Date.parse(v);
    return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === today();
  };

  const run = async (key, fn) => { if (busy) return; setBusy(key); try { await fn(); } finally { setBusy(""); } };
  const award = (g) => run("award-" + g, async () => {
    const { ok, data } = await call("/api/post-office/award", { game: g });
    if (!ok) return setNote(data.error || "Couldn't add Stamps.");
    setNote(`+${AMOUNT[g]} Stamps added`); setBurst((b) => b + 1); load(); refreshPoints();
  });
  const buy = () => {
    if (!st) return setNote("Your Stamp balance is still loading — try again in a moment.");
    if (st.points < 100) return setNote(`You need ${100 - st.points} more Stamps for a Gold Stamp — you have ${st.points} of 100. Play today's games to earn more.`);
    return run("buy", async () => {
    const { ok, data } = await call("/api/post-office/buy-gold", {});
    if (!ok) return setNote(data.error || "Couldn't buy a Gold Stamp.");
    setNote("✦ Gold Stamp added to your wallet"); setBurst((b) => b + 1); load(); refreshPoints();
    });
  };
  const place = (id) => {
    if (!st) return setNote("Your Gold Stamp balance is still loading — try again in a moment.");
    if (st.gold < 1) { setNote("You don't have a Gold Stamp yet — buy one above first."); document.getElementById("gold-buy")?.focus(); return; }
    return run("place-" + id, async () => {
    const { ok, data } = await call(`/api/letters/${id}/gold`, {});
    if (!ok) return setNote(data.error || "Couldn't place gold.");
    setNote("✦ Gold placed. Your letter now rises to the top of the sky."); setBurst((b) => b + 1); load(); loadMine(); refreshPoints();
    });
  };

  if (u === undefined) return <div className="wrap" aria-busy="true" aria-label="Loading Post Office"><div className="po-hero skeleton-block skeleton" /><div className="po-stats">{[0,1,2].map((i) => <div key={i} className="po-stat skeleton-block skeleton" />)}</div></div>;
  if (u === null) return (
    <div className="wrap"><div className="panel po-gate">
      <h2>Log in to visit the Post Office</h2>
      <p className="sub">Play small daily games to collect Stamps, then trade 100 Stamps for a Gold Stamp.</p>
      <Link className="btn" href="/login">Log in</Link>
    </div></div>
  );

  return (
    <div className="wrap">
      <motion.section className="po-hero" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: "easeOut" }}>
        <span className="eyebrow">Daily games</span>
        <h1>The Post Office</h1>
        <p className="sub">Play a few small games each day to collect Stamps. Trade 100 Stamps for a Gold Stamp and place it on one of your open letters. Gold letters rise to the top of the sky.</p>
      </motion.section>

      <div className="po-stats">
        <Stat label="Stamps" value={st ? st.points : "·"} icon="◎" />
        <Stat label="Gold Stamps" value={st ? st.gold : "·"} icon="✦" gold />
        <Stat label="Games played today" value={`${GAMES.filter(done).length}/3`} icon="✉" />
      </div>

      <div className="chips">{TABS.map(([k, l]) => (
        <button key={k} className={"chip" + (tab === k ? " on" : "")} onClick={() => setTab(k)}>{l}</button>
      ))}</div>

      <motion.div key={tab} className="panel game" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: "easeOut" }}>
        {tab === "guess" && <GuessGame done={done("guess")} onWin={() => award("guess")} />}
        {tab === "match" && <MatchGame done={done("match")} onWin={() => award("match")} />}
        {tab === "six" && <SixGame done={done("six")} onWin={() => award("six")} />}
        {tab === "shop" && (
          <div>
            <div className="goldcard">
              <span className="gseal big">✦</span>
              <h2>Gold Stamp</h2>
              <p>Place it on one of your open letters for 3 days. The letter becomes a Premium letter.</p><ul className="perks"><li>Floats above every other letter in the sky</li><li>Golden foil, sparkles and a PREMIUM crown</li><li>A live countdown shows how long it has left</li><li>After 3 days it returns to normal, and you can place another</li></ul>
              <div className="row" style={{ alignItems: "center" }}>
                <button id="gold-buy" className="btn gold" disabled={!!busy} onClick={buy}>{busy === "buy" ? "Buying…" : "Buy for 100 Stamps"}</button>
                <span className="sub">You have {st ? st.gold : 0} Gold Stamps.</span>
              </div>
            </div>
            <h3 style={{ marginTop: 22 }}>Place a Gold Stamp</h3>
            {mine.length === 0 && <p className="sub">You have no open letters. Write one first.</p>}
            {mine.map((l) => (
              <div key={l.id} className="pl-row">
                <span className="pl-text">{l.body}</span>
                <button className="btn sm gold" disabled={!!busy} onClick={() => place(l.id)}>{busy === "place-" + l.id ? "Placing…" : "Place ✦"}</button>
              </div>
            ))}
          </div>
        )}
      </motion.div>

      {note && <p className="po-note toast" role="status">{note}</p>}
      {burst > 0 && <Burst key={burst} emoji="✦" />}
    </div>
  );
}
