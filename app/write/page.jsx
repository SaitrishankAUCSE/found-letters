"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { TAGS } from "@/components/Sky";
import Chips from "@/components/Chips";
import CharMeter from "@/components/CharMeter";
import useCalm from "@/components/useCalm";
import useMe, { refreshMe } from "@/components/useMe";
import usePoints, { refreshPoints } from "@/components/usePoints";
import { checkText } from "@/lib/rules";
import { dayKey, promptForDay, streakView } from "@/lib/prompt";
export default function Write() {
  const u = useMe(), pts = usePoints(!!u), router = useRouter(), calm = useCalm();
  const [body, setBody] = useState(""), [tag, setTag] = useState("kind"), [useGold, setUseGold] = useState(false);
  const [promptOn, setPromptOn] = useState(false), [today, setToday] = useState(null);
  const [err, setErr] = useState(""), [fly, setFly] = useState(false), [sending, setSending] = useState(false), [bad, setBad] = useState(false), [attempt, setAttempt] = useState(0);
  const goldCount = pts?.gold || 0;
  const bodyRef = useRef(null);
  useEffect(() => { if (u === null) router.replace("/login"); }, [u, router]);
  // Arriving from the daily prompt card: attach today's prompt and preselect
  // its mood. The prompt is inspiration above the letter, never forced into
  // the text, and it can be removed with one tap.
  useEffect(() => {
    const key = dayKey(); setToday(key);
    if (new URLSearchParams(window.location.search).get("prompt") === "1") { setPromptOn(true); setTag(promptForDay(key).mood); }
  }, []);
  useEffect(() => { if (goldCount < 1 && useGold) setUseGold(false); }, [goldCount, useGold]);
  async function submit() {
    if (sending || fly) return;
    const localErr = checkText(body);
    if (localErr) { setErr(localErr === "Say a little more." ? `Write at least 5 characters before sending${body.trim().length ? ` (${5 - body.trim().length} more to go)` : ""}.` : localErr); setBad(true); setAttempt((n) => n + 1); bodyRef.current?.focus(); bodyRef.current?.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    setErr(""); setSending(true); setFly(true);
    try {
      const r = await fetch("/api/letters", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body, tag, gold: useGold && goldCount >= 1, day: dayKey(), ...(promptOn ? { promptDay: dayKey() } : {}) }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setFly(false); setSending(false); return setErr(d.error || "Couldn't send."); }
      if (useGold) refreshPoints();
      refreshMe(); // streak on the home card reflects this letter
      const target = d.id ? `/sky?land=${encodeURIComponent(d.id)}` : "/sky";
      setTimeout(() => router.push(target), 650);
    } catch {
      setFly(false); setSending(false); setErr("Couldn't send. Please try again.");
    }
  }
  return (
    <div className="wrap">
      <h2>Write a letter to a stranger</h2>
      <p className="sub">Something small and true. No names, links or contact details. <strong>Daily limit: 3 letters per day.</strong></p>
      {u?.safety?.verifiedOnly && <p className="warn" role="status">Only verified emails can reply to this letter — your Settings → Safety choice. It applies to new letters like this one.</p>}
      {u && !u.verified && <p className="warn" role="status">Your email isn&apos;t verified yet. Posting may ask you to verify first — check your inbox for the link. <button type="button" className="btn sm ghost" onClick={async () => { const r = await fetch("/api/auth/resend", { method: "POST" }); setErr(r.ok ? "Verification email sent — check your inbox, then send your letter." : "Couldn't resend just now. Try again in a minute."); }}>Resend verification email</button></p>}
      <div className="split">
        <div className="panel">
          {today && (promptOn ? (
            <div className="prompt-banner">
              <div>
                <p className="prompt-eyebrow">✉️ Today&apos;s prompt</p>
                <p className="prompt-banner-text">{promptForDay(today).text}</p>
                <p className="sub small">Answer it in your own words — the prompt itself isn&apos;t sent.</p>
              </div>
              <button type="button" className="btn ghost sm" onClick={() => setPromptOn(false)} aria-label="Remove today's prompt">Remove</button>
            </div>
          ) : (
            <div className="prompt-banner quiet">
              <div>
                <p className="prompt-eyebrow">✉️ Today&apos;s prompt</p>
                <p className="prompt-banner-text">{promptForDay(today).text}</p>
                {u && <p className="sub small">{streakView(u.streak, today).line}</p>}
              </div>
              <button type="button" className="btn ghost sm" onClick={() => { setPromptOn(true); setTag(promptForDay(today).mood); bodyRef.current?.focus(); }}>Write with this prompt</button>
            </div>
          ))}
          <textarea ref={bodyRef} maxLength={280} aria-label="Your letter" aria-invalid={bad || undefined} className={bad ? "invalid" : undefined} placeholder="Today I saw a dog wearing sunglasses on the metro... (at least 5 characters)" value={body} onChange={(e) => { setBody(e.target.value); if (err) setErr(""); if (bad && !checkText(e.target.value)) setBad(false); }} />
          <CharMeter value={body} />
          <p className="sub">Pick a mood — <b>Kind</b> is selected to start; change it anytime.</p>
          <Chips id="write" value={tag} onChange={(t) => { setTag(t); if (err) setErr(""); }} options={Object.entries(TAGS).map(([k, t]) => [k, t[0]])} />
          <div className="set-row gold-row" style={{ marginTop: 10, padding: "12px 14px", borderRadius: 14, border: useGold ? "1.5px solid #c68f1e" : "1px solid var(--line)", background: useGold ? "linear-gradient(135deg,#fffef6,#fae8a4)" : "#faf8f5" }}>
            <div>
              <strong>✦ Gold Stamp ({goldCount} available)</strong>
              <div className="sub small">{goldCount > 0 ? "Float above all other letters for 3 days with golden glow & crown." : <span>Trade 100 Stamps for one in the <Link href="/post-office">Post Office →</Link></span>}</div>
            </div>
            <button type="button" role="switch" aria-checked={useGold} className="toggle" onClick={() => { if (goldCount < 1) { setErr("You don't have a Gold Stamp yet — trade 100 Stamps for one in the Post Office."); return; } setErr(""); setUseGold((v) => !v); }} aria-label="Use a Gold Stamp" style={goldCount < 1 ? { opacity: 0.55 } : undefined} />
          </div>
          <p key={attempt} className="err" role="alert">{err}</p>
          <button className={"btn" + (useGold ? " gold" : "")} onClick={submit} disabled={fly || sending}>{sending ? "Sending…" : useGold ? "✦ Send Gold letter into the sky" : "Send it into the sky"}</button>
        </div>
        <div style={{ padding: "14px 8px" }}>
          <motion.div className={"big" + (useGold ? " paper gold" : "")} animate={fly ? (calm ? { opacity: 0 } : { x: 520, y: -360, rotate: 24, scale: 0.22, opacity: 0 }) : { background: useGold ? undefined : TAGS[tag][1], rotate: calm ? 0 : [-1.5, 1.5, -1.5] }}
            transition={fly ? { duration: calm ? 0.2 : 0.75, ease: [0.32, 0, 0.67, 0] } : { background: { duration: 0.35 }, rotate: calm ? { duration: 0.2 } : { repeat: Infinity, duration: 6, ease: "easeInOut" } }}>
            {useGold && (<>
              <span className="sparks" aria-hidden>{[0, 1, 2, 3].map((k) => <i key={k} style={{ "--k": k }} />)}</span>
              <span className="crown">✦ Featured</span>
            </>)}
            <p>{body || <span style={{ opacity: 0.45 }}>Your letter appears here as you write...</span>}</p>
            <div style={{ fontSize: ".75rem", opacity: 0.65, marginTop: 12 }}><motion.span key={useGold ? "gold" : tag} className="mood-badge" initial={calm ? false : { scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 500, damping: 22 }}>{useGold ? "✦ Gold · 3 days featured" : TAGS[tag][0]}</motion.span> · from a stranger</div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
