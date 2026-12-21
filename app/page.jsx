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
  { id: "p1", tag: "lonely", body: "I still keep your favorite mug on the top shelf. I don't use it, I just like knowing it's still there." },
  { id: "p2", tag: "kind", body: "To the stranger who held the elevator while I was crying: you didn't ask anything, and that saved my whole morning." },
  { id: "p3", tag: "advice", body: "You are allowed to outgrow versions of yourself that only existed to survive." },
  { id: "p4", tag: "lonely", body: "Some nights I miss a home that doesn't exist anymore, and people who only know who I used to be." },
  { id: "p5", tag: "kind", body: "I found a single red glove on the bridge. I left it on the railing where the sunlight hits, hoping they find it." },
  { id: "p6", tag: "random", body: "To the person in seat 14C on the night train: you left a book with the last page folded. I finished it. I cried." },
  { id: "p7", tag: "advice", body: "If you're waiting for a sign to forgive yourself for being tired, let this be it." },
  { id: "p8", tag: "lonely", body: "Moved cities last month. The hardest part isn't the quiet apartment — it's not having anyone who knows my usual order." },
  { id: "p9", tag: "kind", body: "I wrote my mom's recipe down today because I realized I won't always be able to call and ask how much salt." },
  { id: "p10", tag: "advice", body: "Don't shrink your tenderness just because the world forgot how to be gentle." },
  { id: "p11", tag: "lonely", body: "It's 2 a.m. and the whole street is asleep. If you're awake too, you're not as alone as the dark makes it feel." },
  { id: "p12", tag: "kind", body: "Someone smiled at me in traffic today and somehow I stopped feeling invisible." },
  { id: "p13", tag: "random", body: "I still wave at trains even when no one can see me. Some tiny piece of me refuses to grow up." },
  { id: "p14", tag: "advice", body: "Write down one thing you survived that you once swore you couldn't. You've been braver than you admit." },
  { id: "p15", tag: "lonely", body: "I typed out 'I miss you' three times tonight and deleted it every single time." },
  { id: "p16", tag: "kind", body: "A barista drew a tiny heart on my cup on the worst anniversary of my life. I kept the sleeve in my wallet." },
  { id: "p17", tag: "funny", body: "Your neighbor's cat is not lost. It has simply decided you look like someone who needs supervision." },
  { id: "p18", tag: "advice", body: "Not every silence means you did something wrong. Sometimes people are just carrying heavy things too." },
  { id: "p19", tag: "random", body: "I smelled the exact rain scent from my childhood today and stood on the sidewalk for five minutes just remembering." },
  { id: "p20", tag: "kind", body: "Whoever needs to hear this: I'm proud of you for getting out of bed when nobody was clapping." },
  { id: "p21", tag: "lonely", body: "I laugh the loudest in crowded rooms and go quiet the second I lock my front door." },
  { id: "p22", tag: "advice", body: "The right people won't make you feel like you're too much for wanting honest conversation." },
  { id: "p23", tag: "random", body: "There's a dog on my street who waits at the window at 5 p.m. every day. I walk past just so he has someone to look at." },
  { id: "p24", tag: "kind", body: "I bought two umbrellas today so I can hand one to the next person caught in the rain." },
  { id: "p25", tag: "lonely", body: "I wish I could tell my younger self that the heavy year really does end, and you do laugh again." },
  { id: "p26", tag: "funny", body: "I made a list of things I'm proud of instead of a to-do list. It was longer than I expected, and I actually smiled." },
  { id: "p27", tag: "advice", body: "If you're reading this on a Monday, take one slow breath before you fix anything." },
  { id: "p28", tag: "kind", body: "Leave a kind note for whoever finds you next. You never know which sentence keeps someone going." },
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
  const shown = u === null ? [...ls, ...PREVIEW_LETTERS] : ls;
  const tick = ls.length ? ls.map((l) => l.body) : [];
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
          <Link className="btn" href="/sky">Explore the sky</Link>{u === null && <Link className="btn ghost" href="/signup">Create an account</Link>}{u && <Link className="btn ghost" href="/write">Write a letter</Link>}
        </motion.div>
      </div>
      <div className="stats">
        <div><b><Count to={ls.length} /></b>letters drifting now</div><div><b>5</b>moods to match</div><div><b>0</b>profile photos</div>
      </div>
      <Sky letters={shown} compact max={28} onPick={() => router.push("/sky")} />
      {tick.length > 0 && <div className="marq"><div>{[...tick, ...tick].map((t, i) => <span key={i}>“{t.length > 60 ? t.slice(0, 60) + "…" : t}”</span>)}</div></div>}
      <div className="grid3">
        {steps.map((s, i) => (
          <motion.div key={s[1]} className="panel" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.12 }} whileHover={{ y: -6, rotate: -0.6 }}>
            <motion.span className="ic" whileHover={{ rotate: [0, -15, 15, 0], scale: 1.2 }}>{s[0]}</motion.span><h2>{s[1]}</h2><p className="sub">{s[2]}</p>
          </motion.div>
        ))}
      </div>
      <motion.div className="cta" initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}>
        <h2>Someone out there is waiting for a letter like yours.</h2><div className="row" style={{ justifyContent: "center" }}>{u === null && <Link className="btn" href="/signup">Send the first one</Link>}{u && <Link className="btn" href="/write">Write a letter</Link>}</div>
      </motion.div>
    </div>
  );
}
