"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { TAGS } from "@/components/Sky";
import Chips from "@/components/Chips";
import useMe from "@/components/useMe";
import usePoints, { refreshPoints } from "@/components/usePoints";
import { checkText } from "@/lib/rules";
export default function Write() {
  const u = useMe(), pts = usePoints(!!u), router = useRouter();
  const [body, setBody] = useState(""), [tag, setTag] = useState("kind"), [useGold, setUseGold] = useState(false);
  const [err, setErr] = useState(""), [fly, setFly] = useState(false), [sending, setSending] = useState(false);
  const goldCount = pts?.gold || 0;
  const bodyRef = useRef(null);
  useEffect(() => { if (u === null) router.replace("/login"); }, [u, router]);
  useEffect(() => { if (goldCount < 1 && useGold) setUseGold(false); }, [goldCount, useGold]);
  async function submit() {
    if (sending || fly) return;
    const localErr = checkText(body);
    if (localErr) { setErr(localErr === "Say a little more." ? "Write at least 5 characters before sending." : localErr); bodyRef.current?.focus(); return; }
    setErr(""); setSending(true); setFly(true);
    try {
      const r = await fetch("/api/letters", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body, tag, gold: useGold && goldCount >= 1 }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setFly(false); setSending(false); return setErr(d.error || "Couldn't send."); }
      if (useGold) refreshPoints();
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
      {u && !u.verified && <p className="warn" role="status">Your email isn&apos;t verified yet. Posting may ask you to verify first — check your inbox for the link. <button type="button" className="btn sm ghost" onClick={async () => { const r = await fetch("/api/auth/resend", { method: "POST" }); setErr(r.ok ? "Verification email sent — check your inbox, then send your letter." : "Couldn't resend just now. Try again in a minute."); }}>Resend verification email</button></p>}
      <div className="split">
        <div className="panel">
          <textarea ref={bodyRef} maxLength={280} aria-label="Your letter" placeholder="Today I saw a dog wearing sunglasses on the metro..." value={body} onChange={(e) => { setBody(e.target.value); if (err) setErr(""); }} />
          <div className="sub" style={{ textAlign: "right" }}>{body.length}/280</div>
          <p className="sub">Pick a mood</p>
          <Chips id="write" value={tag} onChange={(t) => { setTag(t); if (err) setErr(""); }} options={Object.entries(TAGS).map(([k, t]) => [k, t[0]])} />
          <div className="set-row" style={{ marginTop: 10, padding: "12px 14px", borderRadius: 14, border: useGold ? "1.5px solid #c68f1e" : "1px solid var(--line)", background: useGold ? "linear-gradient(135deg,#fffef6,#fae8a4)" : "#faf8f5" }}>
            <div>
              <strong>✦ Gold Stamp ({goldCount} available)</strong>
              <div className="sub small">{goldCount > 0 ? "Float above all other letters for 3 days with golden glow & crown." : <span>Trade 100 Stamps for one in the <Link href="/post-office">Post Office →</Link></span>}</div>
            </div>
            <button type="button" role="switch" aria-checked={useGold} className="toggle" onClick={() => { if (goldCount < 1) { setErr("You don't have a Gold Stamp yet — trade 100 Stamps for one in the Post Office."); return; } setErr(""); setUseGold((v) => !v); }} aria-label="Use a Gold Stamp" style={goldCount < 1 ? { opacity: 0.55 } : undefined} />
          </div>
          <p className="err" role="alert">{err}</p>
          <button className={"btn" + (useGold ? " gold" : "")} onClick={submit} disabled={fly || sending}>{sending ? "Sending…" : useGold ? "✦ Send Gold letter into the sky" : "Send it into the sky"}</button>
        </div>
        <div style={{ padding: "14px 8px" }}>
          <motion.div className={"big" + (useGold ? " paper gold" : "")} animate={fly ? { x: 520, y: -360, rotate: 24, scale: 0.22, opacity: 0 } : { background: useGold ? undefined : TAGS[tag][1], rotate: [-1.5, 1.5, -1.5] }}
            transition={fly ? { duration: 0.75, ease: [0.32, 0, 0.67, 0] } : { background: { duration: 0.4 }, rotate: { repeat: Infinity, duration: 6, ease: "easeInOut" } }}>
            {useGold && (<>
              <span className="sparks" aria-hidden>{[0, 1, 2, 3].map((k) => <i key={k} style={{ "--k": k }} />)}</span>
              <span className="crown">✦ Featured</span>
            </>)}
            <p>{body || <span style={{ opacity: 0.45 }}>Your letter appears here as you write...</span>}</p>
            <div style={{ fontSize: ".75rem", opacity: 0.65, marginTop: 12 }}>{useGold ? "✦ Gold · 3 days featured" : TAGS[tag][0]} · from a stranger</div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
