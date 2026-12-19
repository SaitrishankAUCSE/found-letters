"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { TAGS } from "@/components/Sky";
import Chips from "@/components/Chips";
import Burst from "@/components/Burst";
import useMe, { refreshMe } from "@/components/useMe";

const TODAY = () => new Date().toISOString().slice(0, 10);
const DAY_INDEX = () => Math.floor(Date.now() / 864e5);

const SIX_WORD_PROMPTS = ["midnight train", "forgotten umbrella", "window seat", "warm tea", "last page"];

const DAILY_QUESTIONS = [
  { q: "What small thing made you smile this week?", stranger: "A bakery clerk gave me the last warm croissant without charging extra." },
  { q: "What song feels like a quiet Sunday?", stranger: "Anything acoustic with rain tapping softly against the kitchen window." },
  { q: "What is one tiny habit you're proud of keeping?", stranger: "Making my bed even on mornings when I'm already running late." },
  { q: "If you could send one line to your past self, what would it say?", stranger: "You didn't ruin anything. Keep going — it gets softer." },
];

const UNSCRAMBLE_LINES = [
  "Small kindnesses travel further than we think",
  "Quiet mornings are good for new beginnings",
  "Someone out there is glad you wrote",
  "Better days often start with simple coffee",
];

const MOOD_SETS = [
  [
    { text: "Left my umbrella outside the library for whoever needed it more.", tag: "kind" },
    { text: "Tried to wave back at someone waving at the person behind me. Moving countries.", tag: "funny" },
    { text: "The streetlight outside my window flickered twice right as I made a wish.", tag: "random" },
  ],
  [
    { text: "Rest counts as progress even when your to-do list disagrees.", tag: "advice" },
    { text: "First evening in a new apartment with no curtains and only noodles.", tag: "lonely" },
    { text: "Asked the bus driver if we'd make it in time. He said 'define time.'", tag: "funny" },
  ],
  [
    { text: "Text the friend you've been meaning to check on — they probably miss you too.", tag: "advice" },
    { text: "Saw two strangers share their umbrellas at the crosswalk without saying a word.", tag: "kind" },
    { text: "Still awake at 2 AM listening to cars pass on the wet road.", tag: "lonely" },
  ],
];

const CHAIN_STARTERS = [
  "A folded blue envelope appeared on the park bench",
  "At midnight, the corner bookshop left its front light on",
  "On seat 14C, someone tucked a postcard inside the safety card",
];

const FINISH_PROMPTS = [
  {
    open: "Today on the train, I saw someone carrying...",
    others: [
      "a potted lemon tree wrapped in a wool scarf to keep it warm.",
      "three mismatched umbrellas and smiling at everyone who glanced over.",
      "an old wooden typewriter resting carefully on a folded newspaper.",
    ],
  },
  {
    open: "At the back of the drawer, I finally found...",
    others: [
      "a postcard my best friend sent before we both moved away.",
      "two cinema tickets from the night it poured all the way home.",
      "a tiny brass key with a faded blue ribbon still tied to it.",
    ],
  },
];

const CONSTELLATION_SETS = [
  {
    theme: "Trace the evening walk (1 → 5)",
    nodes: [
      { id: 1, x: 16, y: 28, text: "Sky turns peach", tag: "kind" },
      { id: 2, x: 42, y: 18, text: "Shoes hit gravel", tag: "random" },
      { id: 3, x: 74, y: 30, text: "Bakery lights glow", tag: "funny" },
      { id: 4, x: 58, y: 68, text: "First stars appear", tag: "lonely" },
      { id: 5, x: 24, y: 74, text: "Home feels warm", tag: "advice" },
    ],
  },
  {
    theme: "Trace the letter's journey (1 → 5)",
    nodes: [
      { id: 1, x: 18, y: 68, text: "Ink meets paper", tag: "kind" },
      { id: 2, x: 34, y: 26, text: "Folded with care", tag: "advice" },
      { id: 3, x: 60, y: 20, text: "Floats in sky", tag: "random" },
      { id: 4, x: 80, y: 58, text: "Stranger catches it", tag: "funny" },
      { id: 5, x: 50, y: 76, text: "Two names revealed", tag: "lonely" },
    ],
  },
];

const STAMP_ICONS = ["🦊", "🌙", "🪁", "🦉", "🌵", "✉️"];
const STAMP_COLORS = ["#dff3e4", "#fff7c2", "#dce9fb", "#efe1fb", "#ffe1d6", "#fff1ea"];

function shuffle(arr, seed) {
  const out = [...arr];
  let s = seed;
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const wordCount = (s) => s.trim().split(/\s+/).filter(Boolean).length;

export default function PostOffice() {
  const u = useMe();
  const [tab, setTab] = useState("mood");
  const [notice, setNotice] = useState("");
  const [err, setErr] = useState("");
  const [burst, setBurst] = useState(0);

  const dayKey = TODAY();
  const dayIdx = DAY_INDEX();
  const doneMap = (u && u.gameState && u.gameState[dayKey]) || {};

  // Six-Word Story
  const prompt6 = SIX_WORD_PROMPTS[dayIdx % SIX_WORD_PROMPTS.length];
  const [story, setStory] = useState("");
  const [storyMood, setStoryMood] = useState("kind");

  // Guess the Mood
  const moodSet = MOOD_SETS[dayIdx % MOOD_SETS.length];
  const [moodStep, setMoodStep] = useState(0);
  const [moodScore, setMoodScore] = useState(0);
  const [moodPick, setMoodPick] = useState(null);

  // Unscramble a Line
  const targetLine = UNSCRAMBLE_LINES[dayIdx % UNSCRAMBLE_LINES.length];
  const targetWords = useMemo(() => targetLine.split(" "), [targetLine]);
  const scrambled = useMemo(() => {
    const s = shuffle(targetWords, dayIdx + 42);
    return s.join(" ") === targetLine ? [...targetWords.slice(1), targetWords[0]] : s;
  }, [targetWords, dayIdx, targetLine]);
  const [pickedIdx, setPickedIdx] = useState([]);

  // Match the Prompt
  const dailyQ = DAILY_QUESTIONS[dayIdx % DAILY_QUESTIONS.length];
  const [answer, setAnswer] = useState("");
  const [promptDoneLocal, setPromptDoneLocal] = useState(false);

  // Word Chain
  const chainStart = CHAIN_STARTERS[dayIdx % CHAIN_STARTERS.length];
  const [chainAdd, setChainAdd] = useState("");
  const [chainLines, setChainLines] = useState([chainStart]);

  // Finish the Letter
  const finishP = FINISH_PROMPTS[dayIdx % FINISH_PROMPTS.length];
  const [finishText, setFinishText] = useState("");
  const [finishDoneLocal, setFinishDoneLocal] = useState(false);

  // Connect the Constellation
  const constSet = CONSTELLATION_SETS[dayIdx % CONSTELLATION_SETS.length];
  const [constPicked, setConstPicked] = useState([]);

  // Match the Stamp (Memory)
  const memDeck = useMemo(() => {
    const pairs = STAMP_ICONS.flatMap((icon, idx) => [
      { key: `${idx}a`, pair: idx, icon, color: STAMP_COLORS[idx] },
      { key: `${idx}b`, pair: idx, icon, color: STAMP_COLORS[idx] },
    ]);
    return shuffle(pairs, dayIdx + 99);
  }, [dayIdx]);
  const [memOpen, setMemOpen] = useState([]);
  const [memMatched, setMemMatched] = useState([]);
  const [memLock, setMemLock] = useState(false);

  // Fold & Toss (Paper Plane)
  const tossTargetMood = Object.keys(TAGS)[dayIdx % Object.keys(TAGS).length];
  const [tossFlight, setTossFlight] = useState(null);

  useEffect(() => {
    setErr("");
    setNotice("");
  }, [tab]);

  async function award(game, stamps, meta) {
    setErr("");
    if (!u) {
      setNotice(`Completed! Log in to save +${stamps} Stamps.`);
      setBurst((b) => b + 1);
      return true;
    }
    const r = await fetch("/api/post-office/award", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ game, stamps, meta }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      setErr(d.error || "Couldn't save Stamps.");
      return false;
    }
    setNotice(`+${d.added} Stamps added to your Post Office balance.`);
    setBurst((b) => b + 1);
    refreshMe();
    return true;
  }

  async function buyReward(item) {
    setErr("");
    setNotice("");
    const r = await fetch("/api/post-office/spend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ item }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return setErr(d.error || "Couldn't redeem Stamps.");
    if (item === "gold_stamp") {
      setNotice(`Exchanged! You now have ${d.goldStamps} Gold Stamp${d.goldStamps > 1 ? "s" : ""} — use it on the Write page for a priority gold card.`);
    } else {
      setNotice(`Unlocked +1 extra letter! You can now send up to ${3 + d.extraLetters} letters today.`);
    }
    setBurst((b) => b + 1);
    refreshMe();
  }

  const submitSixWord = async () => {
    const wc = wordCount(story);
    if (wc !== 6) return setErr(`Use exactly 6 words (currently ${wc}).`);
    await award("sixword", 4, { text: story.trim(), mood: storyMood });
  };

  const guessMood = async (chosen) => {
    if (moodPick !== null) return;
    const item = moodSet[moodStep];
    const correct = chosen === item.tag;
    const nextScore = moodScore + (correct ? 1 : 0);
    setMoodPick({ chosen, correct, actual: item.tag });
    setMoodScore(nextScore);
    setTimeout(async () => {
      if (moodStep + 1 < moodSet.length) {
        setMoodStep(moodStep + 1);
        setMoodPick(null);
      } else {
        const earned = nextScore * 2 + (nextScore === moodSet.length ? 2 : 0);
        await award("mood", Math.max(1, earned), { score: nextScore });
      }
    }, 900);
  };

  const toggleWord = (i) => {
    if (doneMap.unscramble) return;
    setPickedIdx((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));
    setErr("");
  };

  const checkUnscramble = async () => {
    const built = pickedIdx.map((i) => scrambled[i]).join(" ");
    if (built === targetLine) await award("unscramble", 3, { line: targetLine });
    else setErr("Not quite — tap words to rearrange and try again.");
  };

  const submitPrompt = async () => {
    if (answer.trim().length < 5) return setErr("Write a few words first.");
    setPromptDoneLocal(true);
    await award("prompt", 3, { answer: answer.trim() });
  };

  const submitChain = async () => {
    const wc = wordCount(chainAdd);
    if (wc < 5 || wc > 8) return setErr(`Add 5 to 8 words (currently ${wc}).`);
    setChainLines((prev) => [...prev, chainAdd.trim()]);
    setChainAdd("");
    await award("chain", 3, { line: chainAdd.trim() });
  };

  const submitFinish = async () => {
    const wc = wordCount(finishText);
    if (wc < 10 || wc > 15) return setErr(`Write 10 to 15 words (currently ${wc}).`);
    setFinishDoneLocal(true);
    await award("finish", 4, { line: finishText.trim() });
  };

  const tapConstNode = async (id) => {
    if (doneMap.constellation || constPicked.includes(id)) return;
    const expected = constPicked.length + 1;
    if (id !== expected) {
      setErr(`Start with #${expected} to keep the constellation connected.`);
      return;
    }
    setErr("");
    const next = [...constPicked, id];
    setConstPicked(next);
    if (next.length === constSet.nodes.length) {
      await award("constellation", 4, { completed: true });
    }
  };

  const flipStamp = async (idx) => {
    if (doneMap.memory || memLock || memOpen.includes(idx) || memMatched.includes(memDeck[idx].pair)) return;
    const nextOpen = [...memOpen, idx];
    setMemOpen(nextOpen);
    if (nextOpen.length === 2) {
      const [a, b] = nextOpen;
      if (memDeck[a].pair === memDeck[b].pair) {
        const nextMatched = [...memMatched, memDeck[a].pair];
        setMemMatched(nextMatched);
        setMemOpen([]);
        if (nextMatched.length === STAMP_ICONS.length) {
          await award("memory", 3, { matched: STAMP_ICONS.length });
        }
      } else {
        setMemLock(true);
        setTimeout(() => { setMemOpen([]); setMemLock(false); }, 700);
      }
    }
  };

  const tossToCloud = async (moodKey, idx) => {
    if (doneMap.toss || tossFlight) return;
    setErr("");
    const targetX = (idx - 2) * 58;
    const hit = moodKey === tossTargetMood;
    setTossFlight({ moodKey, x: targetX, hit });
    setTimeout(async () => {
      if (hit) {
        await award("toss", 3, { mood: moodKey });
      } else {
        setErr(`Drifted into ${TAGS[moodKey][0]}! Aim for the ${TAGS[tossTargetMood][0]} cloud.`);
      }
      setTimeout(() => setTossFlight(null), 500);
    }, 650);
  };

  const tabs = [
    ["mood", `Mood Guess${doneMap.mood ? " ✓" : ""}`],
    ["finish", `Finish Letter${doneMap.finish ? " ✓" : ""}`],
    ["constellation", `Constellation${doneMap.constellation ? " ✓" : ""}`],
    ["memory", `Stamp Match${doneMap.memory ? " ✓" : ""}`],
    ["toss", `Fold & Toss${doneMap.toss ? " ✓" : ""}`],
    ["sixword", `Six-Word${doneMap.sixword ? " ✓" : ""}`],
    ["unscramble", `Unscramble${doneMap.unscramble ? " ✓" : ""}`],
    ["prompt", `Daily Q${doneMap.prompt ? " ✓" : ""}`],
    ["chain", `Word Chain${doneMap.chain ? " ✓" : ""}`],
  ];

  const completedCount = Object.keys(doneMap).length;

  return (
    <div className="wrap" style={{ maxWidth: 800 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2>The Post Office</h2>
          <p className="sub" style={{ marginTop: 0 }}>Quiet daily activities to earn Stamps and unlock extra letters.</p>
        </div>
        <div
          className="panel"
          style={{ margin: 0, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}
        >
          <div>
            <div style={{ fontSize: ".72rem", color: "var(--mut)" }}>Stamps</div>
            <div style={{ fontFamily: "Georgia, serif", fontSize: "1.35rem", color: "var(--acc)" }}>
              📮 {u ? u.stamps || 0 : 0}
            </div>
          </div>
          <div style={{ borderLeft: "1px solid var(--line)", paddingLeft: 12 }}>
            <div style={{ fontSize: ".72rem", color: "var(--mut)" }}>Gold Stamps</div>
            <div style={{ fontFamily: "Georgia, serif", fontSize: "1.35rem", color: "#b8860b" }}>
              ✦ {u ? u.goldStamps || 0 : 0}
            </div>
          </div>
          <button
            type="button"
            className="btn ghost"
            style={{ padding: "8px 12px", fontSize: ".84rem" }}
            disabled={!u || (u.stamps || 0) < 5}
            onClick={() => buyReward("extra_letter")}
          >
            +1 letter (5)
          </button>
          <button
            type="button"
            className="btn"
            style={{ padding: "8px 14px", fontSize: ".84rem", background: "linear-gradient(135deg,#e2b74a,#b8860b)", boxShadow: "0 4px 14px rgba(184,134,11,.32)" }}
            disabled={!u || (u.stamps || 0) < 100}
            onClick={() => buyReward("gold_stamp")}
          >
            ✦ Gold Stamp (100)
          </button>
        </div>
      </div>

      {!u && u !== undefined && (
        <div className="warn">
          <Link href="/login"><u>Log in</u></Link> or <Link href="/signup"><u>create an account</u></Link> to save your Stamps and unlock extra letters.
        </div>
      )}

      <p className="sub" style={{ fontSize: ".85rem", marginBottom: 4 }}>
        Daily progress: {completedCount}/9 completed today
        {u && u.extraLetters > 0 ? ` · +${u.extraLetters} extra letter${u.extraLetters > 1 ? "s" : ""} unlocked` : ""}
      </p>

      <Chips id="postoffice" value={tab} onChange={setTab} options={tabs} />

      <div style={{ position: "relative" }}>
        {burst > 0 && <Burst key={burst} emoji="📮" />}

        {tab === "mood" && (
          <motion.section key="mood" className="panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <h2 style={{ margin: 0 }}>Guess the Mood</h2>
              <span className="sub" style={{ fontSize: ".82rem" }}>+2 each (+2 streak bonus)</span>
            </div>
            {doneMap.mood ? (
              <p className="sub">You finished today&apos;s set ({doneMap.mood.score}/3 right). New notes arrive tomorrow.</p>
            ) : (
              <>
                <p className="sub">Snippet {moodStep + 1} of {moodSet.length} · Score: {moodScore}</p>
                <div className="quote" style={{ background: moodPick ? (TAGS[moodPick.actual] || TAGS.random)[1] : "#fffdf8", transition: "background .3s" }}>
                  &ldquo;{moodSet[moodStep].text}&rdquo;
                </div>
                {moodPick && <p className="sub" style={{ marginTop: -4 }}>{moodPick.correct ? "Spot on!" : `Close — that one was ${TAGS[moodPick.actual][0]}.`}</p>}
                <div className="chips">
                  {Object.entries(TAGS).map(([k, [label]]) => (
                    <button key={k} type="button" className="chip" disabled={!!moodPick} onClick={() => guessMood(k)}><span>{label}</span></button>
                  ))}
                </div>
              </>
            )}
          </motion.section>
        )}

        {tab === "finish" && (
          <motion.section key="finish" className="panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <h2 style={{ margin: 0 }}>Finish the Letter</h2>
              <span className="sub" style={{ fontSize: ".82rem" }}>+4 Stamps · daily</span>
            </div>
            <p className="sub">Continue this opening line in <b>10 to 15 words</b> to unlock 3 strangers&apos; endings.</p>
            <div className="quote" style={{ background: TAGS.random[1] }}>{finishP.open}</div>
            {doneMap.finish || finishDoneLocal ? (
              <div style={{ display: "grid", gap: 10 }}>
                <div className="quote" style={{ background: TAGS.kind[1], margin: 0 }}>
                  <div className="sub" style={{ fontSize: ".75rem", marginBottom: 4 }}>Your ending</div>
                  {doneMap.finish?.line || finishText}
                </div>
                {finishP.others.map((o, i) => (
                  <div key={i} className="quote" style={{ background: "#fffdf8", margin: 0 }}>
                    <div className="sub" style={{ fontSize: ".75rem", marginBottom: 4 }}>Stranger {i + 1}</div>
                    {o}
                  </div>
                ))}
              </div>
            ) : (
              <>
                <textarea maxLength={180} style={{ minHeight: 84 }} placeholder="Finish the sentence in 10–15 words..." value={finishText} onChange={(e) => { setFinishText(e.target.value); setErr(""); }} />
                <div className="sub" style={{ textAlign: "right", fontSize: ".82rem", marginTop: -6 }}>{wordCount(finishText)} words (10–15)</div>
                <button className="btn" onClick={submitFinish}>Unlock strangers&apos; endings</button>
              </>
            )}
          </motion.section>
        )}

        {tab === "constellation" && (
          <motion.section key="constellation" className="panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <h2 style={{ margin: 0 }}>Connect the Constellation</h2>
              <span className="sub" style={{ fontSize: ".82rem" }}>+4 Stamps · daily</span>
            </div>
            <p className="sub">{constSet.theme}</p>
            <div className="sky" style={{ height: 280 }}>
              <svg className="lines" viewBox="0 0 100 100" preserveAspectRatio="none">
                {constPicked.map((id, i) => {
                  if (i === 0) return null;
                  const a = constSet.nodes.find((n) => n.id === constPicked[i - 1]);
                  const b = constSet.nodes.find((n) => n.id === id);
                  return (
                    <motion.line
                      key={`${a.id}-${b.id}`}
                      x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                      stroke="#c2553a" strokeWidth=".6"
                      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45 }}
                    />
                  );
                })}
              </svg>
              {constSet.nodes.map((n) => {
                const active = constPicked.includes(n.id) || doneMap.constellation;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => tapConstNode(n.id)}
                    style={{
                      position: "absolute",
                      left: `${n.x}%`,
                      top: `${n.y}%`,
                      transform: "translate(-50%, -50%)",
                      background: (TAGS[n.tag] || TAGS.random)[1],
                      border: active ? "2px solid var(--acc)" : "1px solid #d9d2c9",
                      borderRadius: 8,
                      padding: "6px 10px",
                      fontSize: ".75rem",
                      color: "#2b2620",
                      cursor: "pointer",
                      boxShadow: active ? "0 4px 16px rgba(194,85,58,.28)" : "0 2px 8px rgba(0,0,0,.08)",
                      zIndex: 2,
                      whiteSpace: "nowrap",
                    }}
                  >
                    <b>{n.id}.</b> {n.text}
                  </button>
                );
              })}
            </div>
            {doneMap.constellation && <p className="sub" style={{ marginTop: 10 }}>Constellation complete! New sky pattern tomorrow.</p>}
          </motion.section>
        )}

        {tab === "memory" && (
          <motion.section key="memory" className="panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <h2 style={{ margin: 0 }}>Match the Stamp</h2>
              <span className="sub" style={{ fontSize: ".82rem" }}>+3 Stamps · untimed</span>
            </div>
            <p className="sub">Calm 6-pair memory game. Flip cards to match the postal icons.</p>
            {doneMap.memory ? (
              <p className="sub">All 6 pairs matched today! Come back tomorrow for a fresh board.</p>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 10 }}>
                {memDeck.map((c, idx) => {
                  const shown = memOpen.includes(idx) || memMatched.includes(c.pair);
                  return (
                    <motion.button
                      key={c.key}
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => flipStamp(idx)}
                      style={{
                        height: 76,
                        borderRadius: 10,
                        border: memMatched.includes(c.pair) ? "2px solid var(--acc)" : "1px solid var(--line)",
                        background: shown ? c.color : "#fffdf8",
                        fontSize: shown ? "1.8rem" : "1.1rem",
                        color: "var(--mut)",
                        cursor: "pointer",
                        boxShadow: "0 2px 8px rgba(0,0,0,.06)",
                        touchAction: "manipulation",
                      }}
                    >
                      {shown ? c.icon : "✦"}
                    </motion.button>
                  );
                })}
              </div>
            )}
          </motion.section>
        )}

        {tab === "toss" && (
          <motion.section key="toss" className="panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <h2 style={{ margin: 0 }}>Fold &amp; Toss</h2>
              <span className="sub" style={{ fontSize: ".82rem" }}>+3 Stamps · daily</span>
            </div>
            <p className="sub">
              Today&apos;s letter wants the <b style={{ color: "var(--acc)" }}>{TAGS[tossTargetMood][0]}</b> mood cloud. Tap a cloud to launch your paper plane.
            </p>
            {doneMap.toss ? (
              <p className="sub">Landed right inside the {TAGS[tossTargetMood][0]} cloud today!</p>
            ) : (
              <div style={{ position: "relative", padding: "18px 8px 60px", borderRadius: 16, border: "1px solid var(--line)", background: "radial-gradient(circle at 50% 0%, #fff1ea, #fff 70%)", overflow: "hidden" }}>
                <div style={{ display: "flex", justifyContent: "space-around", gap: 6, flexWrap: "wrap" }}>
                  {Object.entries(TAGS).map(([k, [label, col]], idx) => (
                    <motion.button
                      key={k}
                      type="button"
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.94 }}
                      onClick={() => tossToCloud(k, idx)}
                      style={{
                        background: col,
                        border: k === tossTargetMood ? "2px dashed var(--acc)" : "1px solid rgba(0,0,0,.08)",
                        borderRadius: 999,
                        padding: "10px 14px",
                        font: "inherit",
                        fontSize: ".86rem",
                        color: "#2b2620",
                        cursor: "pointer",
                        touchAction: "manipulation",
                      }}
                    >
                      {label}
                    </motion.button>
                  ))}
                </div>
                <motion.div
                  style={{ position: "absolute", left: "50%", bottom: 12, marginLeft: -17, pointerEvents: "none" }}
                  animate={
                    tossFlight
                      ? { x: tossFlight.x, y: -72, scale: 0.72, rotate: tossFlight.x > 0 ? 18 : -18, opacity: tossFlight.hit ? 1 : 0.65 }
                      : { x: 0, y: 0, scale: 1, rotate: -10, opacity: 1 }
                  }
                  transition={{ duration: 0.6, ease: "easeOut" }}
                >
                  <svg width="34" height="34" viewBox="0 0 24 24" fill="#c2553a">
                    <path d="M2 12 22 2 15 22 11 14z" />
                  </svg>
                </motion.div>
              </div>
            )}
          </motion.section>
        )}

        {tab === "sixword" && (
          <motion.section key="sixword" className="panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <h2 style={{ margin: 0 }}>Six-Word Story</h2>
              <span className="sub" style={{ fontSize: ".82rem" }}>+4 Stamps · daily</span>
            </div>
            <p className="sub">Today&apos;s prompt: <b>&ldquo;{prompt6}&rdquo;</b>. Write a complete mood story in exactly six words.</p>
            {doneMap.sixword ? (
              <div className="quote" style={{ background: (TAGS[doneMap.sixword.mood] || TAGS.kind)[1] }}>
                {doneMap.sixword.text || "Completed today — come back tomorrow for a new prompt."}
              </div>
            ) : (
              <>
                <input placeholder="Six words, one quiet moment..." value={story} onChange={(e) => { setStory(e.target.value); setErr(""); }} />
                <div className="sub" style={{ textAlign: "right", fontSize: ".82rem", marginTop: -4 }}>{wordCount(story)}/6 words</div>
                <div className="chips">
                  {Object.entries(TAGS).map(([k, [label, col]]) => (
                    <button key={k} type="button" className={"chip" + (storyMood === k ? " on" : "")} style={storyMood === k ? { background: "var(--ink)", color: "#fff", borderColor: "var(--ink)" } : { background: col, borderColor: "transparent" }} onClick={() => setStoryMood(k)}>
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
                <button className="btn" onClick={submitSixWord}>Stamp &amp; save</button>
              </>
            )}
          </motion.section>
        )}

        {tab === "unscramble" && (
          <motion.section key="unscramble" className="panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <h2 style={{ margin: 0 }}>Unscramble a Line</h2>
              <span className="sub" style={{ fontSize: ".82rem" }}>+3 Stamps · untimed</span>
            </div>
            <p className="sub">Tap the words in order to rebuild today&apos;s note. No timer, no rush.</p>
            {doneMap.unscramble ? (
              <div className="quote" style={{ background: TAGS.advice[1] }}>{targetLine}</div>
            ) : (
              <>
                <div className="quote" style={{ minHeight: 54 }}>
                  {pickedIdx.length ? (
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {pickedIdx.map((idx) => (
                        <button key={idx} type="button" className="chip on" style={{ background: "var(--ink)", color: "#fff" }} onClick={() => toggleWord(idx)}>
                          <span>{scrambled[idx]}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <span className="sub" style={{ fontSize: ".9rem" }}>Tap words below to place them here...</span>
                  )}
                </div>
                <div className="chips">
                  {scrambled.map((w, i) => (
                    <button key={i} type="button" className="chip" disabled={pickedIdx.includes(i)} style={{ opacity: pickedIdx.includes(i) ? 0.3 : 1 }} onClick={() => toggleWord(i)}>
                      <span>{w}</span>
                    </button>
                  ))}
                </div>
                <div className="row">
                  <button className="btn ghost" type="button" onClick={() => { setPickedIdx([]); setErr(""); }}>Clear</button>
                  <button className="btn" type="button" disabled={pickedIdx.length !== scrambled.length} onClick={checkUnscramble}>Check line</button>
                </div>
              </>
            )}
          </motion.section>
        )}

        {tab === "prompt" && (
          <motion.section key="prompt" className="panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <h2 style={{ margin: 0 }}>Match the Prompt</h2>
              <span className="sub" style={{ fontSize: ".82rem" }}>+3 Stamps · daily</span>
            </div>
            <p className="sub"><b>{dailyQ.q}</b></p>
            {doneMap.prompt || promptDoneLocal ? (
              <div className="split" style={{ gap: 12 }}>
                <div className="quote" style={{ background: TAGS.kind[1], margin: 0 }}>
                  <div className="sub" style={{ fontSize: ".75rem", marginBottom: 4 }}>Your answer</div>
                  {doneMap.prompt?.answer || answer}
                </div>
                <div className="quote" style={{ background: TAGS.random[1], margin: 0 }}>
                  <div className="sub" style={{ fontSize: ".75rem", marginBottom: 4 }}>A stranger&apos;s answer</div>
                  {dailyQ.stranger}
                </div>
              </div>
            ) : (
              <>
                <textarea maxLength={180} style={{ minHeight: 84 }} placeholder="Write a quiet, honest answer..." value={answer} onChange={(e) => { setAnswer(e.target.value); setErr(""); }} />
                <button className="btn" onClick={submitPrompt}>Compare with a stranger</button>
              </>
            )}
          </motion.section>
        )}

        {tab === "chain" && (
          <motion.section key="chain" className="panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <h2 style={{ margin: 0 }}>Word Chain</h2>
              <span className="sub" style={{ fontSize: ".82rem" }}>+3 Stamps · daily</span>
            </div>
            <p className="sub">Continue today&apos;s anonymous line by adding <b>5 to 8 words</b>.</p>
            <div className="quote" style={{ background: TAGS.lonely[1] }}>
              {chainLines.join(" ")}{doneMap.chain?.line && !chainLines.includes(doneMap.chain.line) ? ` ${doneMap.chain.line}` : ""}
            </div>
            {doneMap.chain ? (
              <p className="sub">Your line has been added to today&apos;s chain. Come back tomorrow for a new opening.</p>
            ) : (
              <>
                <input placeholder="Add 5 to 8 words to continue..." value={chainAdd} onChange={(e) => { setChainAdd(e.target.value); setErr(""); }} />
                <div className="sub" style={{ textAlign: "right", fontSize: ".82rem", marginTop: -4 }}>{wordCount(chainAdd)} words (5–8)</div>
                <button className="btn" onClick={submitChain}>Add to chain</button>
              </>
            )}
          </motion.section>
        )}
      </div>

      {notice && <div className="warn" style={{ background: "#eef8f0", borderColor: "#c5e6cc", color: "#214e2a" }}>{notice}</div>}
      <p className="err">{err}</p>
    </div>
  );
}
