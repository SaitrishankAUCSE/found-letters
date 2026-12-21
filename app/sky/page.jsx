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
  const [tag, setTag] = useState(""), [ls, setLs] = useState([]), [pick, setPick] = useState(null), [landId, setLandId] = useState("");
  const [text, setText] = useState(""), [err, setErr] = useState(""), [sent, setSent] = useState(false), [notice, setNotice] = useState(""), [loaded, setLoaded] = useState(false), [loadErr, setLoadErr] = useState("");
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("land") || "";
    if (!id) return;
    setLandId(id);
    window.history.replaceState({}, "", "/sky");
    const t = setTimeout(() => setLandId(""), 3800);
    return () => clearTimeout(t);
  }, []);
  const load = useCallback(() => fetch("/api/letters").then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || "Couldn't load letters."); setLs(d.letters || []); setLoadErr(""); }).catch((e) => setLoadErr(e.message)).finally(() => setLoaded(true)), []);
  useEffect(() => {
    load();
    if (typeof window !== "undefined" && typeof window.__flSubscribeLetters === "function") {
      const unsub = window.__flSubscribeLetters("", (live, subErr) => { if (subErr || !live) { setLoaded(true); setLoadErr((p) => p || "Live letters couldn't load (" + (subErr?.code || "unknown") + "). Please refresh."); return; } setLoaded(true); setLoadErr("");
        setLs((prev) => {
          const scoreById = new Map(prev.map((x) => [String(x.id), x.score || 0]));
          return live.map((l) => ({ ...l, score: l.mine ? 0 : (scoreById.get(String(l.id)) || 0) }));
        });
      });
      return () => { if (typeof unsub === "function") unsub(); };
    }
  }, [load]);
  useEffect(() => {
    if (!pick || sent) return;
    const onKey = (e) => { if (e.key === "Escape") setPick(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pick, sent]);
  const choose = (l) => { if (l.mine) { setNotice("That's your letter — it's drifting, waiting for someone to catch it."); return; } setNotice(""); if (!u) return router.push("/signup"); setPick(l); setText(""); setErr(""); setSent(false); };
  const shown = tag ? ls.filter((l) => l.tag === tag) : ls;
  const surprise = () => { const o = shown.filter((l) => !l.mine); if (o.length) choose(o[Math.floor(Math.random() * o.length)]); };
  async function send() {
    const r = await post(`/api/letters/${pick.id}/claim`, { body: text }), d = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(d.error || "Couldn't send."); if (r.status === 409) load(); return; }
    setSent(true); setTimeout(() => router.push("/mine?thread=" + encodeURIComponent(pick.id)), 1700);
  }
  const report = async () => { await post(`/api/letters/${pick.id}/report`); setPick(null); setNotice("Thanks — reported. We'll take a look."); load(); };
  return (
    <div className="wrap">
      <h2>The sky</h2>
      <p className="sub">Tap a letter to catch it. Orange glow means it feels like yours.</p>{notice && <p className="sub" role="status">{notice}</p>}
      <Chips id="sky" value={tag} onChange={setTag} options={[["", "All"], ...Object.entries(TAGS).map(([k, t]) => [k, t[0]])]}>
        <button className="chip" onClick={surprise}><span>🎲 Surprise me</span></button>
      </Chips>
      <Sky letters={shown} onPick={choose} landId={landId} emptyText={!loaded ? "Letters are drifting in…" : loadErr && !ls.length ? loadErr : tag ? `No ${TAGS[tag][0].toLowerCase()} letters yet — write one.` : undefined} />
      <AnimatePresence>
        {pick && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => e.target === e.currentTarget && !sent && setPick(null)}>
            <motion.div className="sheet" role="dialog" aria-modal="true" aria-label="Reply to a letter" initial={{ scale: 0.8, y: 50, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={{ type: "spring", damping: 18 }}>
              {sent ? (
                <motion.div style={{ textAlign: "center", padding: 24 }} initial={{ scale: 0.5 }} animate={{ scale: 1 }}>
                  <Burst /><motion.div style={{ fontSize: 60 }} animate={{ y: [0, -16, 0], rotate: [0, 8, -8, 0] }} transition={{ repeat: Infinity, duration: 1.2 }}>✉️</motion.div>
                  <h2>Sent</h2><p className="sub">Your reply is flying over.</p>
                </motion.div>
              ) : (<>
                <div className="flap"><motion.i initial={{ rotateX: 0 }} animate={{ rotateX: 180 }} transition={{ delay: 0.25, duration: 0.6 }} /></div>
                <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }}>
                  <h2>Someone left this for you</h2><div className="quote">{pick.body}</div>
                  <textarea autoFocus maxLength={280} aria-label="Your reply" placeholder="Write back..." value={text} onChange={(e) => setText(e.target.value)} />
                  <p className="err" role="alert">{err}</p>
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
