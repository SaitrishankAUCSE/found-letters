"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import Sky, { TAGS } from "@/components/Sky";
import Chips from "@/components/Chips";
import Burst from "@/components/Burst";
import useMe from "@/components/useMe";

const post = (url, body) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });

export default function SkyPage() {
  const u = useMe(), router = useRouter();
  const [tag, setTag] = useState(""), [allLs, setAllLs] = useState([]), [pick, setPick] = useState(null);
  const [text, setText] = useState(""), [err, setErr] = useState(""), [sent, setSent] = useState(false);

  const load = useCallback(() => fetch("/api/letters").then((r) => r.json()).then((d) => setAllLs(d.letters || [])), []);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!pick || sent) return;
    const onKey = (e) => { if (e.key === "Escape") setPick(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pick, sent]);

  const ls = tag ? allLs.filter((l) => l.tag === tag) : allLs;
  const counts = {};
  allLs.forEach((l) => { counts[l.tag] = (counts[l.tag] || 0) + 1; });

  const choose = (l) => { if (l.mine) return; if (!u) return router.push("/signup"); setPick(l); setText(""); setErr(""); setSent(false); };
  const surprise = () => { const o = ls.filter((l) => !l.mine); if (o.length) choose(o[Math.floor(Math.random() * o.length)]); };
  async function send() {
    const r = await post(`/api/letters/${pick.id}/claim`, { body: text }), d = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(d.error || "Couldn't send."); if (r.status === 409) load(); return; }
    setSent(true); setTimeout(() => router.push("/mine"), 1700);
  }
  const report = async () => { await post(`/api/letters/${pick.id}/report`); setPick(null); load(); };

  return (
    <div className="wrap">
      <h2>The sky</h2>
      <p className="sub">Move your mouse to look around. Drag letters, tap one to catch it. Orange glow means it feels like yours.</p>
      <Chips
        id="sky"
        value={tag}
        onChange={setTag}
        options={[
          ["", `All${allLs.length ? ` · ${allLs.length}` : ""}`],
          ...Object.entries(TAGS).map(([k, t]) => [k, `${t[0]}${counts[k] ? ` · ${counts[k]}` : ""}`]),
        ]}
      >
        <button className="chip" onClick={surprise}><span>🎲 Surprise me</span></button>
      </Chips>
      <Sky letters={ls} onPick={choose} />
      {tag && !ls.length && (
        <div style={{ textAlign: "center", marginTop: 14 }}>
          <button className="btn ghost" onClick={() => setTag("")}>Show all letters</button>
        </div>
      )}
      <AnimatePresence>
        {pick && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => e.target === e.currentTarget && !sent && setPick(null)}>
            <motion.div className="sheet" initial={{ scale: 0.8, y: 50, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={{ type: "spring", damping: 18 }}>
              {sent ? (
                <motion.div style={{ textAlign: "center", padding: 24 }} initial={{ scale: 0.5 }} animate={{ scale: 1 }}>
                  <Burst /><motion.div style={{ fontSize: 60 }} animate={{ y: [0, -16, 0], rotate: [0, 8, -8, 0] }} transition={{ repeat: Infinity, duration: 1.2 }}>✉️</motion.div>
                  <h2>Sent</h2><p className="sub">Your reply is flying over.</p>
                </motion.div>
              ) : (<>
                <div className="flap"><motion.i initial={{ rotateX: 0 }} animate={{ rotateX: 180 }} transition={{ delay: 0.25, duration: 0.6 }} /></div>
                <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }}>
                  <h2>{pick.gold ? "✦ A Gold Stamp letter" : "Someone left this for you"}</h2>
                  <div className={"quote" + (pick.gold ? " big gold" : "")} style={{ background: pick.gold ? undefined : (TAGS[pick.tag] || TAGS.random)[1], minHeight: pick.gold ? 0 : undefined }}>{pick.body}</div>
                  <textarea maxLength={280} placeholder="Write back..." value={text} onChange={(e) => setText(e.target.value)} />
                  <div className="sub" style={{ textAlign: "right", fontSize: ".8rem", marginTop: -6 }}>{text.length}/280</div>
                  <p className="err">{err}</p>
                  <div className="row"><button className="btn ghost" onClick={report}>Report</button><button className="btn ghost" onClick={() => setPick(null)}>Put it back</button><button className="btn" onClick={send}>Send reply</button></div>
                </motion.div>
              </>)}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
