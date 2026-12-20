"use client";
import { useEffect, useState } from "react";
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
  const [i, setI] = useState(0), [score, setScore] = useState(0), [pick, setPick] = useState(null), [end, setEnd] = useState(false);
  const choose = (m) => {
    if (pick || end) return;
    setPick(m);
    const s = score + (m === GUESS[i].mood ? 1 : 0);
    setScore(s);
    setTimeout(() => {
      setPick(null);
      if (i === GUESS.length - 1) { setEnd(true); if (s === GUESS.length) onWin(); }
      else setI(i + 1);
    }, 900);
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
      <motion.div key={i} className="quote big-q" initial={{ opacity: 0, rotate: -2, y: 10 }} animate={{ opacity: 1, rotate: 0, y: 0 }}>{GUESS[i].text}</motion.div>
      <div className="chips">{MOODS.map(([k, l]) => (
        <motion.button key={k} type="button" className={"chip" + (pick === k ? " on" : "")} whileTap={{ scale: 0.92 }} onClick={() => choose(k)}>{l}</motion.button>
      ))}</div>
    </div>
  );
}

function MatchGame({ done, onWin }) {
  const [deck] = useState(() => [...SYMBOLS, ...SYMBOLS].map((v, id) => ({ id, v })).sort(() => Math.random() - 0.5));
  const [open, setOpen] = useState([]), [found, setFound] = useState([]);
  const flip = (c) => {
    if (open.length === 2 || open.includes(c.id) || found.includes(c.id)) return;
    const next = [...open, c.id];
    setOpen(next);
    if (next.length === 2) {
      const [a, b] = next.map((id) => deck.find((x) => x.id === id));
      setTimeout(() => {
        if (a.v === b.v) { const f = [...found, a.id, b.id]; setFound(f); if (f.length === deck.length) onWin(); }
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
  const [t, setT] = useState(""), [err, setErr] = useState("");
  const words = t.trim() ? t.trim().split(/\s+/).length : 0;
  const submit = () => {
    if (words !== 6) return setErr("Use exactly six words.");
    setErr(""); onWin();
  };
  return (
    <div>
      <p className="sub">Write a complete story in exactly six words. Only the word count is checked. Your story is not posted.</p>
      <textarea maxLength={200} value={t} onChange={(e) => setT(e.target.value)} placeholder="The last letter arrived before the sender was born." />
      <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <span className={"sub" + (words === 6 ? " good" : "")}>{words}/6 words</span>
        <button className="btn sm" disabled={done} onClick={submit}>{done ? "Earned today" : "Submit for 4 Stamps"}</button>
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
  const [st, setSt] = useState(null), [tab, setTab] = useState("guess"), [note, setNote] = useState(""), [burst, setBurst] = useState(0), [mine, setMine] = useState([]);
  const load = () => call("/api/post-office").then(({ ok, data }) => ok && setSt(data));
  const loadMine = () => call("/api/mine").then(({ ok, data }) => ok && setMine((data.letters || []).filter((l) => l.role === "author" && l.status === "open")));
  useEffect(() => { if (u) { load(); loadMine(); } }, [u]); // eslint-disable-line
  const done = (g) => !!st && st.awards && st.awards[g] === today();

  const award = async (g) => {
    const { ok, data } = await call("/api/post-office/award", { game: g });
    if (!ok) return setNote(data.error || "Couldn't add Stamps.");
    setNote(`+${AMOUNT[g]} Stamps added`); setBurst((b) => b + 1); load(); refreshPoints();
  };
  const buy = async () => {
    const { ok, data } = await call("/api/post-office/buy-gold", {});
    if (!ok) return setNote(data.error || "Couldn't buy a Gold Stamp.");
    setNote("✦ Gold Stamp added to your wallet"); setBurst((b) => b + 1); load(); refreshPoints();
  };
  const place = async (id) => {
    const { ok, data } = await call(`/api/letters/${id}/gold`, {});
    if (!ok) return setNote(data.error || "Couldn't place gold.");
    setNote("✦ Gold placed. Your letter now rises to the top of the sky."); setBurst((b) => b + 1); load(); loadMine(); refreshPoints();
  };

  if (u === undefined) return null;
  if (u === null) return (
    <div className="wrap"><div className="panel po-gate">
      <h2>Log in to visit the Post Office</h2>
      <p className="sub">Play small daily games to collect Stamps, then trade 100 Stamps for a Gold Stamp.</p>
      <Link className="btn" href="/login">Log in</Link>
    </div></div>
  );

  return (
    <div className="wrap">
      <motion.section className="po-hero" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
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

      <motion.div key={tab} className="panel game" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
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
                <button className="btn gold" disabled={!st || st.points < 100} onClick={buy}>Buy for 100 Stamps</button>
                <span className="sub">You have {st ? st.gold : 0} Gold Stamps.</span>
              </div>
            </div>
            <h3 style={{ marginTop: 22 }}>Place a Gold Stamp</h3>
            {mine.length === 0 && <p className="sub">You have no open letters. Write one first.</p>}
            {mine.map((l) => (
              <div key={l.id} className="pl-row">
                <span className="pl-text">{l.body}</span>
                <button className="btn sm gold" onClick={() => place(l.id)}>Place ✦</button>
              </div>
            ))}
          </div>
        )}
      </motion.div>

      {note && <p className="po-note">{note}</p>}
      {burst > 0 && <Burst key={burst} emoji="✦" />}
    </div>
  );
}
