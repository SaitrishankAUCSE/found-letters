"use client";
import { useCallback, useEffect, useRef, useState } from "react";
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
  const [reporting, setReporting] = useState(false), [reason, setReason] = useState(""), [busy, setBusy] = useState(false), [skel, setSkel] = useState(3);
  useEffect(() => { const n = parseInt(localStorage.getItem("fl-sky-count") || "", 10); if (n > 0) setSkel(Math.min(8, n)); }, []);
  useEffect(() => { if (loaded) try { localStorage.setItem("fl-sky-count", String(Math.max(1, Math.min(8, ls.length || 3)))); } catch {} }, [loaded, ls.length]);
  const replyRef = useRef(null), reasonsRef = useRef(null);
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
  const choose = (l) => { if (l.mine) { setNotice("That's your letter — it's drifting, waiting for someone to catch it."); return; } setNotice(""); if (!u) return router.push("/signup"); setPick(l); setText(""); setErr(""); setSent(false); setReporting(false); setReason(""); };
  const shown = tag ? ls.filter((l) => l.tag === tag) : ls;
  const surprise = () => { const o = shown.filter((l) => !l.mine); if (!loaded) return setNotice("Letters are still drifting in…"); if (!o.length) return setNotice(tag ? `No ${TAGS[tag][0].toLowerCase()} letters to catch yet — try All, or write one.` : "No letters to catch yet — write the first one."); choose(o[Math.floor(Math.random() * o.length)]); };
  async function send() {
    if (busy) return;
    if (text.trim().length < 5) { setErr("Write at least 5 characters before sending your reply."); replyRef.current?.focus(); return; }
    setBusy(true);
    try {
      const r = await post(`/api/letters/${pick.id}/claim`, { body: text }), d = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(d.error || "Couldn't send."); if (r.status === 409) load(); return; }
      setSent(true); setTimeout(() => router.push("/mine?thread=" + encodeURIComponent(pick.id)), 900);
    } catch { setErr("Couldn't send. Please try again."); } finally { setBusy(false); }
  }
  const report = async () => {
    if (busy) return;
    if (!reason) { setErr("Choose a reason above, then tap Report letter."); reasonsRef.current?.querySelector("button")?.focus(); return; }
    setBusy(true);
    try {
      const r = await post(`/api/letters/${pick.id}/report`, { reason });
      if (!r.ok) { setErr("Couldn't report just now. Please try again."); return; }
      setPick(null); setReporting(false); setReason(""); setNotice("Thanks — reported. We'll take a look."); load();
    } catch { setErr("Couldn't report just now. Please try again."); } finally { setBusy(false); }
  };
  return (
    <div className="wrap">
      <h2>The sky</h2>
      <p className="sub">Tap a letter to catch it. Orange glow means it feels like yours.</p>{notice && <p className="toast" role="status">{notice}</p>}
      <Chips id="sky" value={tag} onChange={setTag} options={[["", "All"], ...Object.entries(TAGS).map(([k, t]) => [k, t[0]])]}>
        <button className="chip" onClick={surprise}><span>🎲 Surprise me</span></button>
      </Chips>
      <Sky letters={shown} loading={!loaded} skeletonCount={skel} onPick={choose} landId={landId} emptyText={!loaded ? "Letters are drifting in…" : loadErr && !ls.length ? loadErr : tag ? `No ${TAGS[tag][0].toLowerCase()} letters yet — write one.` : undefined} />
      <AnimatePresence>
        {pick && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => e.target === e.currentTarget && !sent && setPick(null)}>
            <motion.div className="sheet" role="dialog" aria-modal="true" aria-label="Reply to a letter" initial={{ scale: 0.96, y: 16, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 380, damping: 30 }}>
              {sent ? (
                <motion.div style={{ textAlign: "center", padding: 24 }} initial={{ scale: 0.5 }} animate={{ scale: 1 }}>
                  <Burst /><motion.div style={{ fontSize: 60 }} animate={{ y: [0, -16, 0], rotate: [0, 8, -8, 0] }} transition={{ repeat: Infinity, duration: 1.2 }}>✉️</motion.div>
                  <h2>Sent</h2><p className="sub">Your reply is flying over.</p>
                </motion.div>
              ) : (<>
                <div className="flap"><motion.i initial={{ rotateX: 0 }} animate={{ rotateX: 180 }} transition={{ delay: 0.05, duration: 0.28 }} /></div>
                <motion.div initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.08, duration: 0.24, ease: "easeOut" }}>
                  {reporting ? (<>
                    <h2>Report this letter?</h2>
                    <p className="sub">Tell us why. The writer won't be told it was you. You can cancel and keep replying instead.</p>
                    <div className="quote">{pick.body}</div>
                    <div ref={reasonsRef} className="chips" role="radiogroup" aria-label="Report reason">{[["spam", "Spam or selling"], ["unkind", "Unkind or unsafe"], ["personal", "Personal details"], ["other", "Something else"]].map(([k, l]) => (
                      <button key={k} type="button" role="radio" aria-checked={reason === k} className={"chip" + (reason === k ? " on" : "")} onClick={() => { setReason(k); setErr(""); }}>{l}</button>
                    ))}</div>
                    <p className="err" role="alert">{err}</p>
                    <div className="row"><button className="btn ghost" disabled={busy} onClick={() => { setReporting(false); setReason(""); setErr(""); }}>Cancel — undo</button><button className="btn" disabled={busy} onClick={report}>{busy ? "Reporting…" : "Report letter"}</button></div>
                  </>) : (<>
                    <h2>Someone left this for you</h2><div className="quote">{pick.body}</div>{u && !u.verified && <p className="warn" role="status">Your email isn&apos;t verified yet — if sending asks you to verify, use the link in your inbox, or resend it from Settings.</p>}
                    <textarea ref={replyRef} autoFocus maxLength={280} aria-label="Your reply" placeholder="Write back..." value={text} onChange={(e) => { setText(e.target.value); if (err) setErr(""); }} />
                    <p className="err" role="alert">{err}</p>
                    <div className="row"><button className="btn ghost" disabled={busy} onClick={() => { setReporting(true); setErr(""); }}>Report</button><button className="btn ghost" disabled={busy} onClick={() => setPick(null)}>Put it back</button><button className="btn" disabled={busy} onClick={send}>{busy ? "Sending…" : "Send reply"}</button></div>
                  </>)}
                </motion.div>
              </>)}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
