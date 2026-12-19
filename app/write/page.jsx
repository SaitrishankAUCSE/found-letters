"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { TAGS } from "@/components/Sky";
import Chips from "@/components/Chips";
import useMe, { refreshMe } from "@/components/useMe";
export default function Write() {
  const u = useMe(), router = useRouter();
  const [body, setBody] = useState(""), [tag, setTag] = useState("kind"), [gold, setGold] = useState(false), [err, setErr] = useState(""), [fly, setFly] = useState(false);
  useEffect(() => { if (u === null) router.replace("/login"); }, [u, router]);
  async function submit() {
    const r = await fetch("/api/letters", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body, tag, gold }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return setErr(d.error || "Couldn't send.");
    if (gold) refreshMe();
    setFly(true); setTimeout(() => router.push("/sky"), 1500);
  }
  const hasGold = u && (u.goldStamps || 0) > 0;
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
          {hasGold && (
            <button
              type="button"
              className={"chip" + (gold ? " on" : "")}
              style={{
                marginTop: 6,
                marginBottom: 8,
                background: gold ? "linear-gradient(135deg,#e2b74a,#b8860b)" : "#fffaf0",
                borderColor: "#c9972b",
                color: gold ? "#fffdf5" : "#7a5808",
              }}
              onClick={() => setGold((g) => !g)}
            >
              <span>✦ Use Gold Stamp ({u.goldStamps} available) — priority card</span>
            </button>
          )}
          <p className="err">{err}</p>
          <button className="btn" onClick={submit} disabled={fly}>Send it into the sky</button>
        </div>
        <div style={{ padding: "14px 8px" }}>
          <motion.div className={"big" + (gold ? " gold" : "")} animate={fly ? { x: 520, y: -340, rotate: 24, scale: 0.25, opacity: 0 } : { background: gold ? "#f9e9b8" : TAGS[tag][1], rotate: [-1.5, 1.5, -1.5] }}
            transition={fly ? { duration: 1.3, ease: "easeIn" } : { background: { duration: 0.4 }, rotate: { repeat: Infinity, duration: 6, ease: "easeInOut" } }}>
            {gold && <span className="gold-seal" style={{ fontSize: ".68rem", padding: "3px 9px", top: 10, right: 12 }}>✦ Gold Stamp</span>}
            {body || <span style={{ opacity: 0.45 }}>Your letter appears here as you write...</span>}
            <div style={{ fontSize: ".75rem", opacity: 0.55, marginTop: 12 }}>{TAGS[tag][0]} · from a stranger</div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
