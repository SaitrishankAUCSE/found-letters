"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { TAGS } from "@/components/Sky";
import Chips from "@/components/Chips";
import useMe from "@/components/useMe";
import { checkText } from "@/lib/rules";
export default function Write() {
  const u = useMe(), router = useRouter();
  const [body, setBody] = useState(""), [tag, setTag] = useState("kind"), [err, setErr] = useState(""), [fly, setFly] = useState(false), [sending, setSending] = useState(false);
  useEffect(() => { if (u === null) router.replace("/login"); }, [u, router]);
  async function submit() {
    if (sending || fly) return;
    const localErr = checkText(body);
    if (localErr) { setErr(localErr); return; }
    setErr(""); setSending(true); setFly(true);
    try {
      const r = await fetch("/api/letters", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body, tag }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setFly(false); setSending(false); return setErr(d.error || "Couldn't send."); }
      const target = d.id ? `/sky?land=${encodeURIComponent(d.id)}` : "/sky";
      setTimeout(() => router.push(target), 650);
    } catch {
      setFly(false); setSending(false); setErr("Couldn't send. Please try again.");
    }
  }
  return (
    <div className="wrap">
      <h2>Write a letter to a stranger</h2>
      <p className="sub">Something small and true. No names, links or contact details. Up to three letters a day.</p>
      <div className="split">
        <div className="panel">
          <textarea maxLength={280} placeholder="Today I saw a dog wearing sunglasses on the metro..." value={body} onChange={(e) => setBody(e.target.value)} />
          <div className="sub" style={{ textAlign: "right" }}>{body.length}/280</div>
          <p className="sub">Pick a mood</p>
          <Chips id="write" value={tag} onChange={setTag} options={Object.entries(TAGS).map(([k, t]) => [k, t[0]])} />
          <p className="err">{err}</p>
          <button className="btn" onClick={submit} disabled={fly || sending}>{sending ? "Sending…" : "Send it into the sky"}</button>
        </div>
        <div style={{ padding: "14px 8px" }}>
          <motion.div className="big" animate={fly ? { x: 520, y: -360, rotate: 24, scale: 0.22, opacity: 0 } : { background: TAGS[tag][1], rotate: [-1.5, 1.5, -1.5] }}
            transition={fly ? { duration: 0.75, ease: [0.32, 0, 0.67, 0] } : { background: { duration: 0.4 }, rotate: { repeat: Infinity, duration: 6, ease: "easeInOut" } }}>
            {body || <span style={{ opacity: 0.45 }}>Your letter appears here as you write...</span>}
            <div style={{ fontSize: ".75rem", opacity: 0.55, marginTop: 12 }}>{TAGS[tag][0]} · from a stranger</div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
