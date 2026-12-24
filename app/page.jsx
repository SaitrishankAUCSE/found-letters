"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Sky from "@/components/Sky";
import DailyPrompt from "@/components/DailyPrompt";
import useMe, { refreshMe } from "@/components/useMe";
import { dismissOnboarding } from "@/components/Onboarding";
import { onboardingDone, onboardingDismissed } from "@/lib/onboarding";
// Showcase letters for the landing board only: clearly labelled Example/Preview,
// never counted as real letters, never catchable — tapping one goes to signup.
const EXAMPLES = [
  { id: "example-kind-1", tag: "kind", example: true, body: "To whoever is holding it together quietly — I see you. Rest is allowed too." },
  { id: "example-lonely-1", tag: "lonely", example: true, body: "Some nights the room feels too quiet. I just wanted one person to know I was here." },
  { id: "example-advice-1", tag: "advice", example: true, body: "Start smaller than your fear. One honest sentence today is still a beginning." },
  { id: "example-funny-1", tag: "funny", example: true, body: "I rehearse phone calls, then panic when they answer exactly as rehearsed." },
  { id: "example-random-1", tag: "random", example: true, body: "I still wave back at trains. Some part of me hopes someone waves too." },
  { id: "example-kind-2", tag: "kind", example: true, body: "You are not behind. You are becoming, at the speed a real life allows." },
  { id: "example-lonely-2", tag: "lonely", example: true, body: "Everyone thinks I'm the strong one. I wish someone would ask twice." },
  { id: "example-advice-2", tag: "advice", example: true, body: "Call the person. Pride is heavy; a two-minute hello is not." },
];
const steps = [
  ["✈️", "Drift", "Letters float in a shared sky. No photos, no follower counts, no profiles to scroll. Just words.", "/sky", "Explore the sky"],
  ["✨", "Feel", "Letters that sound like yours glow. We match by mood and the words you use, not by who you are.", "/sky", "Catch a letter"],
  ["🤝", "Keep", "Write back and forth. When you both choose to keep each other, pen names are revealed and the chat stays open.", "/mine", "My people"],
];
export default function Home() {
  const u = useMe(), [ls, setLs] = useState([]), [loaded, setLoaded] = useState(false), [loadErr, setLoadErr] = useState(""), [obHidden, setObHidden] = useState(false), router = useRouter();
  useEffect(() => { try { if (u?.pen && localStorage.getItem("fl-ob-dismissed-" + u.pen)) setObHidden(true); } catch {} }, [u?.pen]);
  const showObCard = !!u && !onboardingDone(u) && !onboardingDismissed(u) && !obHidden;
  const hideObCard = async () => { setObHidden(true); try { localStorage.setItem("fl-ob-dismissed-" + u.pen, "1"); } catch {} await dismissOnboarding(); refreshMe(); };
  useEffect(() => { fetch("/api/letters").then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || "load"); setLs(d.letters || []); }).catch((e) => setLoadErr(e.message === "load" ? "Couldn't load letters. Please refresh." : e.message)).finally(() => setLoaded(true)); }, []);
  // Real letters first and primary. Examples only fill the board up to 8 when
  // real letters are few (incl. while loading, so guests never see an empty
  // board); counts and ticker below stay real-only.
  const real = ls.filter((l) => !l.mine); // own letter excluded from count, board and ticker alike
  const fill = loaded ? Math.max(0, EXAMPLES.length - real.length) : EXAMPLES.length;
  const shown = [...real, ...EXAMPLES.slice(0, fill)];
  const hasExamples = fill > 0;
  const tick = real.length ? real.map((l) => l.body) : [];
  return (
    <div className="wrap">
      <div className="hero">
        <div className="blob blob-a" aria-hidden="true" />
        <div className="blob blob-b" aria-hidden="true" />
        <svg className="plane" width="34" height="34" viewBox="0 0 24 24" fill="#c2553a" aria-hidden="true">
          <path d="M2 12 22 2 15 22 11 14z" />
        </svg>
        <h1>Find people by what they <span className="hl">write,</span> not how they look.</h1>
        <p className="sub">Leave an anonymous letter. Find one that feels like yours. Write back, and see where it goes.</p>
        <div className="row">
          <Link className="btn" href="/sky">{u ? "Catch a letter" : "Explore the sky"}</Link>{u ? <Link className="btn ghost" href="/write">Write a letter</Link> : <Link className="btn ghost" href="/signup">Create an account</Link>}
        </div>
      </div>
      <div className="stats">
        <div><b aria-label={loaded && !loadErr ? undefined : "Loading letter count"}>{loaded && !loadErr ? real.length : "…"}</b>{loaded && real.length === 1 ? "letter" : "letters"} drifting now</div><div><b>5</b>moods to match</div><div><b>0</b>profile photos</div>
      </div>
      <DailyPrompt user={u} />
      {showObCard && (
        <section className="panel ob-card" aria-label="Complete your profile">
          <div>
            <h2>Make the sky feel like yours</h2>
            <p className="sub">Five quick questions — your moods, interests and style. Private, and letters that match you will glow.</p>
          </div>
          <div className="row ob-card-actions">
            <Link className="btn sm" href="/welcome">Answer in 30 seconds</Link>
            <button type="button" className="btn ghost sm" onClick={hideObCard}>Not now</button>
          </div>
        </section>
      )}
      {loadErr && <p className="err" role="alert">{loadErr}</p>}
      <Sky letters={shown} compact showcase max={28} onPick={(l) => router.push(l.example ? (u ? "/write" : "/signup") : "/sky")} />
      {hasExamples && <p className="showcase-note">Example letters, for preview — join to catch a real one.</p>}
      {tick.length > 0 && <div className="marq"><div>{[...tick, ...tick].map((t, i) => <span key={i}>“{t.length > 60 ? t.slice(0, 60) + "…" : t}”</span>)}</div></div>}
      <div className="grid3">
        {steps.map((s) => (
          <Link key={s[1]} href={s[3]} className="panel step-panel step-link">
            <span className="ic">{s[0]}</span><h2>{s[1]}</h2><p className="sub">{s[2]}</p><span className="step-go">{s[4]} →</span>
          </Link>
        ))}
      </div>
      <div className="cta">
        <h2>Someone out there is waiting for a letter like yours.</h2><div className="row" style={{ justifyContent: "center" }}>{u ? <><Link className="btn" href="/write">Write a letter</Link><Link className="btn ghost" href="/sky">Catch a letter</Link></> : <Link className="btn" href="/signup">Send the first one</Link>}</div><p className="sub" style={{ marginTop: 14 }}><Link href="/how">How it works →</Link></p>
      </div>
    </div>
  );
}
