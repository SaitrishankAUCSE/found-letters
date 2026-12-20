"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Sky from "@/components/Sky";
import useMe from "@/components/useMe";
const HEAD = "Find people by what they write, not how they look.".split(" ");
const steps = [
  ["✈️", "Drift", "Letters float in a shared sky. No photos, no follower counts, no profiles to scroll. Just words."],
  ["✨", "Feel", "Letters that sound like yours glow. We match by mood and the words you use, not by who you are."],
  ["🤝", "Keep", "Write back and forth. When you both choose to keep each other, pen names are revealed and the chat stays open."],
];
const PREVIEW_LETTERS = [
  { id: "p1", tag: "kind", body: "I found a single red glove on the bridge. I hope whoever lost it has the other one." },
  { id: "p2", tag: "random", body: "To the person in seat 14C on the night train: you left a book with the last page folded. I finished it. It was good." },
  { id: "p3", tag: "funny", body: "Your neighbor's cat is not lost. It has simply chosen you." },
  { id: "p4", tag: "advice", body: "If you're reading this on a Monday, you're doing better than you think." },
  { id: "p5", tag: "funny", body: "I bought two mangoes today and ate one on the way home. No regrets." },
  { id: "p6", tag: "lonely", body: "It's quiet tonight. If you're up late too, hello from the other side of the screen." },
];
const FALLBACK = PREVIEW_LETTERS.map((l) => l.body);
function Count({ to }) {
  const [n, setN] = useState(0);
  useEffect(() => { let f, s; const step = (t) => { s = s || t; const p = Math.min((t - s) / 1200, 1); setN(Math.round(to * p)); if (p < 1) f = requestAnimationFrame(step); }; f = requestAnimationFrame(step); return () => cancelAnimationFrame(f); }, [to]);
  return n;
}
export default function Home() {
  const u = useMe(), [ls, setLs] = useState([]), router = useRouter();
  useEffect(() => { fetch("/api/letters").then((r) => r.json()).then((d) => setLs(d.letters || [])).catch(() => {}); }, []);
  const shown = u ? ls : (ls.length ? ls : PREVIEW_LETTERS);
  const tick = shown.length ? shown.map((l) => l.body) : (u ? [] : FALLBACK);
  return (
    <div className="wrap">
      <div className="hero">
        <motion.div className="blob" style={{ width: 280, height: 280, background: "#ffd9cc", left: -60, top: -20 }} animate={{ x: [0, 40, 0], y: [0, 30, 0] }} transition={{ repeat: Infinity, duration: 9 }} />
        <motion.div className="blob" style={{ width: 240, height: 240, background: "#d9e7ff", right: -40, top: 40 }} animate={{ x: [0, -30, 0], y: [0, 40, 0] }} transition={{ repeat: Infinity, duration: 11 }} />
        <motion.svg className="plane" width="34" height="34" viewBox="0 0 24 24" fill="#c2553a" animate={{ x: [-60, 760], y: [60, -10, 70], rotate: [12, -8, 14], opacity: [0, 1, 1, 0] }} transition={{ repeat: Infinity, duration: 12, ease: "easeInOut", repeatDelay: 3 }}>
          <path d="M2 12 22 2 15 22 11 14z" />
        </motion.svg>
        <h1>{HEAD.map((w, i) => (
          <motion.span key={i} className={w.startsWith("write") ? "hl" : ""} style={{ display: "inline-block", marginRight: "0.25em" }}
            initial={{ opacity: 0, y: 30, rotateX: -60 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ delay: 0.1 + i * 0.07, type: "spring", stiffness: 100 }}>{w}</motion.span>))}</h1>
        <motion.p className="sub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }}>Leave an anonymous letter. Find one that feels like yours. Write back, and see where it goes.</motion.p>
        <motion.div className="row" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1 }}>
          <Link className="btn" href="/sky">Explore the sky</Link><Link className="btn ghost" href="/signup">Create an account</Link>
        </motion.div>
      </div>
      <div className="stats">
        <div><b><Count to={ls.length} /></b>letters drifting now</div><div><b>5</b>moods to match</div><div><b>0</b>profile photos</div>
      </div>
      <Sky letters={shown} compact onPick={() => router.push("/sky")} />
      {tick.length > 0 && <div className="marq"><div>{[...tick, ...tick].map((t, i) => <span key={i}>“{t.length > 60 ? t.slice(0, 60) + "…" : t}”</span>)}</div></div>}
      <div className="grid3">
        {steps.map((s, i) => (
          <motion.div key={s[1]} className="panel" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.12 }} whileHover={{ y: -6, rotate: -0.6 }}>
            <motion.span className="ic" whileHover={{ rotate: [0, -15, 15, 0], scale: 1.2 }}>{s[0]}</motion.span><h2>{s[1]}</h2><p className="sub">{s[2]}</p>
          </motion.div>
        ))}
      </div>
      <motion.div className="cta" initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}>
        <h2>Someone out there is waiting for a letter like yours.</h2><div className="row" style={{ justifyContent: "center" }}><Link className="btn" href="/signup">Send the first one</Link></div>
      </motion.div>
    </div>
  );
}
