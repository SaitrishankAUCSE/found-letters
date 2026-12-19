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

const SIX_WORD_PROMPTS = [
  "midnight train",
  "forgotten umbrella",
  "window seat",
  "warm tea",
  "last page",
];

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

function shuffleWords(words, seed) {
  const arr = [...words];
  let s = seed;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.join(" ") === words.join(" ") ? [...words.slice(1), words[0]] : arr;
}

const wordCount = (s) => s.trim().split(/\s+/).filter(Boolean).length;

export default function PostOffice() {
  const u = useMe();
  const [tab, setTab] = useState("sixword");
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
  const scrambled = useMemo(() => shuffleWords(targetWords, dayIdx + 42), [targetWords, dayIdx]);
  const [pickedIdx, setPickedIdx] = useState([]);

  // Match the Prompt
  const dailyQ = DAILY_QUESTIONS[dayIdx % DAILY_QUESTIONS.length];
  const [answer, setAnswer] = useState("");
  const [promptDoneLocal, setPromptDoneLocal] = useState(false);

  // Word Chain
  const chainStart = CHAIN_STARTERS[dayIdx % CHAIN_STARTERS.length];
  const [chainAdd, setChainAdd] = useState("");
  const [chainLines, setChainLines] = useState([chainStart]);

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

  async function buyExtraLetter() {
    setErr("");
    setNotice("");
    const r = await fetch("/api/post-office/spend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ item: "extra_letter" }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return setErr(d.error || "Couldn't redeem Stamps.");
    setNotice(`Unlocked +1 extra letter! You can now send up to ${3 + d.extraLetters} letters today.`);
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
    }, 950);
  };

  const toggleWord = (i) => {
    if (doneMap.unscramble) return;
    setPickedIdx((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));
    setErr("");
  };

  const checkUnscramble = async () => {
    const built = pickedIdx.map((i) => scrambled[i]).join(" ");
    if (built === targetLine) {
      await award("unscramble", 3, { line: targetLine });
    } else {
      setErr("Not quite — tap words to rearrange and try again.");
    }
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

  const tabs = [
    ["sixword", `Six-Word${doneMap.sixword ? " ✓" : ""}`],
    ["mood", `Mood Guess${doneMap.mood ? " ✓" : ""}`],
    ["unscramble", `Unscramble${doneMap.unscramble ? " ✓" : ""}`],
    ["prompt", `Daily Q${doneMap.prompt ? " ✓" : ""}`],
    ["chain", `Word Chain${doneMap.chain ? " ✓" : ""}`],
  ];

  const completedCount = Object.keys(doneMap).length;

  return (
    <div className="wrap" style={{ maxWidth: 760 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2>The Post Office</h2>
          <p className="sub" style={{ marginTop: 0 }}>Quiet daily activities to earn Stamps and unlock extra letters.</p>
        </div>
        <div
          className="panel"
          style={{ margin: 0, padding: "12px 16px", display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}
        >
          <div>
            <div style={{ fontSize: ".75rem", color: "var(--mut)" }}>Your Stamps</div>
            <div style={{ fontFamily: "Georgia, serif", fontSize: "1.4rem", color: "var(--acc)" }}>
              📮 {u ? u.stamps || 0 : 0}
            </div>
          </div>
          <button
            type="button"
            className="btn ghost"
            style={{ padding: "8px 14px", fontSize: ".88rem" }}
            disabled={!u || (u.stamps || 0) < 5}
            onClick={buyExtraLetter}
          >
            +1 extra letter (5 Stamps)
          </button>
        </div>
      </div>

      {!u && u !== undefined && (
        <div className="warn">
          <Link href="/login"><u>Log in</u></Link> or <Link href="/signup"><u>create an account</u></Link> to save your Stamps and unlock extra letters.
        </div>
      )}

      <p className="sub" style={{ fontSize: ".85rem", marginBottom: 4 }}>
        Daily progress: {completedCount}/5 completed today
        {u && u.extraLetters > 0 ? ` · +${u.extraLetters} extra letter${u.extraLetters > 1 ? "s" : ""} unlocked` : ""}
      </p>

      <Chips id="postoffice" value={tab} onChange={setTab} options={tabs} />

      <div style={{ position: "relative" }}>
        {burst > 0 && <Burst key={burst} emoji="📮" />}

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
                <input
                  placeholder="Six words, one quiet moment..."
                  value={story}
                  onChange={(e) => { setStory(e.target.value); setErr(""); }}
                />
                <div className="sub" style={{ textAlign: "right", fontSize: ".82rem", marginTop: -4 }}>
                  {wordCount(story)}/6 words
                </div>
                <div className="chips">
                  {Object.entries(TAGS).map(([k, [label, col]]) => (
                    <button
                      key={k}
                      type="button"
                      className={"chip" + (storyMood === k ? " on" : "")}
                      style={storyMood === k ? { background: "var(--ink)", color: "#fff", borderColor: "var(--ink)" } : { background: col, borderColor: "transparent" }}
                      onClick={() => setStoryMood(k)}
                    >
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
                <button className="btn" onClick={submitSixWord}>Stamp &amp; save</button>
              </>
            )}
          </motion.section>
        )}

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
                <div
                  className="quote"
                  style={{ background: moodPick ? (TAGS[moodPick.actual] || TAGS.random)[1] : "#fffdf8", transition: "background .3s" }}
                >
                  &ldquo;{moodSet[moodStep].text}&rdquo;
                </div>
                {moodPick && (
                  <p className="sub" style={{ marginTop: -4 }}>
                    {moodPick.correct ? "Spot on!" : `Close — that one was ${TAGS[moodPick.actual][0]}.`}
                  </p>
                )}
                <div className="chips">
                  {Object.entries(TAGS).map(([k, [label]]) => (
                    <button key={k} type="button" className="chip" disabled={!!moodPick} onClick={() => guessMood(k)}>
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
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
                    <button
                      key={i}
                      type="button"
                      className="chip"
                      disabled={pickedIdx.includes(i)}
                      style={{ opacity: pickedIdx.includes(i) ? 0.3 : 1 }}
                      onClick={() => toggleWord(i)}
                    >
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
                <input
                  placeholder="Add 5 to 8 words to continue..."
                  value={chainAdd}
                  onChange={(e) => { setChainAdd(e.target.value); setErr(""); }}
                />
                <div className="sub" style={{ textAlign: "right", fontSize: ".82rem", marginTop: -4 }}>
                  {wordCount(chainAdd)} words (5–8)
                </div>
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
