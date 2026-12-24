"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import Sky, { TAGS } from "@/components/Sky";
import Chips from "@/components/Chips";
import Burst from "@/components/Burst";
import useMe from "@/components/useMe";
import CharMeter from "@/components/CharMeter";
import useCalm from "@/components/useCalm";
import BlockConfirm from "@/components/BlockConfirm";
import Reactions from "@/components/Reactions";
import { REPORT_REASONS } from "@/lib/safety";
// On-device hides: fallback when server hides aren't switched on yet, and
// the record of letters hidden here. Labelled as on-device in the toast.
const localHides = () => { try { return new Set(JSON.parse(localStorage.getItem("fl-hidden-letters") || "[]").map(String)); } catch { return new Set(); } };
const saveLocalHides = (s) => { try { localStorage.setItem("fl-hidden-letters", JSON.stringify([...s])); } catch {} };
const post = (url, body) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });
export default function SkyPage() {
  const u = useMe(), router = useRouter(), calm = useCalm();
  const [tag, setTag] = useState(""), [ls, setLs] = useState([]), [pick, setPick] = useState(null), [landId, setLandId] = useState("");
  const [text, setText] = useState(""), [err, setErr] = useState(""), [sent, setSent] = useState(false), [notice, setNotice] = useState(""), [loaded, setLoaded] = useState(false), [loadErr, setLoadErr] = useState("");
  const [reporting, setReporting] = useState(false), [reason, setReason] = useState(""), [busy, setBusy] = useState(false), [skel, setSkel] = useState(3), [replyBad, setReplyBad] = useState(false);
  const [blocking, setBlocking] = useState(false), [hiddenLocal, setHiddenLocal] = useState(() => new Set()), [undoHide, setUndoHide] = useState(null);
  useEffect(() => { setHiddenLocal(localHides()); }, []);
  useEffect(() => { const n = parseInt(localStorage.getItem("fl-sky-count") || "", 10); if (n > 0) setSkel(Math.min(8, n)); }, []);
  useEffect(() => { if (loaded) try { localStorage.setItem("fl-sky-count", String(Math.max(1, Math.min(8, ls.length || 3)))); } catch {} }, [loaded, ls.length]);
  const replyRef = useRef(null), reasonsRef = useRef(null);
  useEffect(() => {
    const mood = new URLSearchParams(window.location.search).get("mood") || "";
    if (TAGS[mood]) setTag(mood);
    const id = new URLSearchParams(window.location.search).get("land") || "";
    if (!id) return;
    setLandId(id);
    window.history.replaceState({}, "", mood ? "/sky?mood=" + mood : "/sky");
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
  const choose = (l) => { if (l.mine) { setNotice("That's your letter — it's drifting, waiting for someone to catch it."); return; } setNotice(""); setUndoHide(null); if (!u) return router.push("/signup"); setPick(l); setText(""); setErr(""); setSent(false); setReporting(false); setBlocking(false); setReason(""); };
  const visible = ls.filter((l) => l.mine || !hiddenLocal.has(String(l.id)));
  const shown = tag ? visible.filter((l) => l.tag === tag) : visible;
  const surprise = () => { const o = shown.filter((l) => !l.mine); if (!loaded) return setNotice("Letters are still drifting in…"); if (!o.length) return setNotice(tag ? `No ${TAGS[tag][0].toLowerCase()} letters to catch yet — try All, or write one.` : "No letters to catch yet — write the first one.");
    // Weighted, not rigged: letters that feel like you (chosen moods, your
    // history) are likelier, every letter can still be picked.
    const weights = o.map((l) => 1 + Math.min(6, Math.max(0, l.score || 0)));
    let r = Math.random() * weights.reduce((s, w) => s + w, 0), pickL = o[o.length - 1];
    for (let i = 0; i < o.length; i++) { r -= weights[i]; if (r <= 0) { pickL = o[i]; break; } }
    choose(pickL); };
  async function send() {
    if (busy) return;
    if (pick.verifiedOnly && u && !u.verified) { setErr("The writer only accepts replies from verified emails. Verify yours, then catch this letter."); return; }
    if (text.trim().length < 5) { setErr("Write at least 5 characters before sending your reply."); setReplyBad(true); replyRef.current?.focus(); replyRef.current?.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    setBusy(true);
    try {
      const r = await post(`/api/letters/${pick.id}/claim`, { body: text }), d = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(d.error || "Couldn't send."); if (r.status === 409) load(); return; }
      setSent(true); setTimeout(() => router.push("/mine?thread=" + encodeURIComponent(pick.id)), 900);
    } catch { setErr("Couldn't send. Please try again."); } finally { setBusy(false); }
  }
  const hideLocally = (id) => { const s = localHides(); s.add(String(id)); saveLocalHides(s); setHiddenLocal(s); };
  const report = async () => {
    if (busy) return;
    if (!reason) { setErr("Choose a reason above, then tap Report letter."); reasonsRef.current?.querySelector("button")?.focus(); return; }
    setBusy(true);
    try {
      const r = await post(`/api/letters/${pick.id}/report`, { reason }), d = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(d.error || "Couldn't report just now. Please try again."); return; }
      if (d.hidden === false) hideLocally(pick.id); // server hide not on yet: hide here
      setPick(null); setReporting(false); setReason("");
      setNotice(d.already ? "Already reported — this letter is hidden from your sky." : "Thanks — reported and hidden from your sky. Three reports hide a letter for everyone.");
      load();
    } catch { setErr("Couldn't report just now. Please try again."); } finally { setBusy(false); }
  };
  const hide = async () => {
    if (busy) return;
    setBusy(true);
    const id = pick.id;
    try {
      const r = await post("/api/safety", { action: "hide", letterId: id }), d = await r.json().catch(() => ({}));
      setPick(null);
      if (r.ok) { setNotice("Letter hidden from your sky."); setUndoHide({ id, local: false }); load(); }
      else { hideLocally(id); setNotice("Hidden on this device — server hiding isn't switched on yet."); setUndoHide({ id, local: true }); }
    } catch { hideLocally(id); setPick(null); setNotice("Hidden on this device. Check your connection to hide it everywhere."); setUndoHide({ id, local: true }); }
    finally { setBusy(false); }
  };
  const undo = async () => {
    if (!undoHide) return;
    const { id, local } = undoHide; setUndoHide(null); setNotice("");
    if (local) { const s = localHides(); s.delete(String(id)); saveLocalHides(s); setHiddenLocal(s); return; }
    await post("/api/safety", { action: "unhide", letterId: id }).catch(() => {});
    load();
  };
  const block = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await post("/api/safety", { action: "block-letter", letterId: pick.id }), d = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(d.error || "Couldn't block just now. Please try again."); return; }
      setPick(null); setBlocking(false); setNotice("Blocked. Their letters are out of your sky — undo anytime in Settings → Safety."); load();
    } catch { setErr("Couldn't block just now. Please try again."); } finally { setBusy(false); }
  };
  const resendVerify = async () => {
    const r = await post("/api/auth/resend");
    setErr(r.ok ? "Verification email sent — check your inbox, tap the link, then catch this letter." : "Couldn't resend just now. Try again in a minute.");
  };
  return (
    <div className="wrap">
      <h2>The sky</h2>
      <p className="sub">Tap a letter to catch it. Orange glow means it feels like yours.</p>
      {notice && (undoHide
        ? <p className="toast undo" role="status"><span>{notice}</span><button type="button" onClick={undo}>Undo</button></p>
        : <p className="toast" role="status">{notice}</p>)}
      <Chips id="sky" value={tag} onChange={setTag} options={[["", "All"], ...Object.entries(TAGS).map(([k, t]) => [k, t[0]])]}>
        <button className="chip" onClick={surprise}><span>🎲 Surprise me</span></button>
      </Chips>
      <Sky letters={visible} filterTag={tag} loading={!loaded} skeletonCount={skel} onPick={choose} landId={landId}
        emptyText={loadErr && !ls.length ? loadErr : tag ? `No ${TAGS[tag][0].toLowerCase()} letters drifting right now.` : undefined}
        emptyAction={!loaded ? null : loadErr && !ls.length ? { label: "Try again", onClick: load } : tag ? { label: "Show all letters", onClick: () => setTag("") } : { label: "Write the first letter", onClick: () => router.push("/write") }} />
      <AnimatePresence>
        {pick && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: calm ? 0 : 0.18 }} onClick={(e) => e.target === e.currentTarget && !sent && setPick(null)}>
            <motion.div className="sheet" role="dialog" aria-modal="true" aria-label="Reply to a letter" initial={calm ? false : { scale: 0.95, y: 22, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={calm ? { opacity: 0 } : { scale: 0.96, y: 18, opacity: 0 }} transition={calm ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}>
              {sent ? (
                <motion.div style={{ textAlign: "center", padding: 24 }} initial={calm ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 380, damping: 20 }}>
                  <Burst /><motion.div style={{ fontSize: 60 }} animate={calm ? { y: 0 } : { y: [0, -14, 0], rotate: [0, 8, -8, 0] }} transition={calm ? { duration: 0 } : { repeat: Infinity, duration: 1.2 }}>✉️</motion.div>
                  <h2>Sent</h2><p className="sub">Your reply is flying over.</p>
                </motion.div>
              ) : (<>
                <div className="flap"><motion.i initial={{ rotateX: 0 }} animate={{ rotateX: 180 }} transition={calm ? { duration: 0 } : { delay: 0.04, duration: 0.26, ease: "easeOut" }} /></div>
                <motion.div initial={calm ? false : { y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={calm ? { duration: 0 } : { delay: 0.06, duration: 0.2, ease: "easeOut" }}>
                  {reporting ? (<>
                    <h2>Report this letter?</h2>
                    <p className="sub">Tell us why. The writer won't be told it was you. You can cancel and keep replying instead.</p>
                    <div className="quote">{pick.body}</div>
                    <div ref={reasonsRef} className="chips" role="radiogroup" aria-label="Report reason">{REPORT_REASONS.map(([k, l]) => (
                      <button key={k} type="button" role="radio" aria-checked={reason === k} className={"chip" + (reason === k ? " on" : "")} onClick={() => { setReason(k); setErr(""); }}>{l}</button>
                    ))}</div>
                    <p className="err" role="alert">{err}</p>
                    <div className="row"><button className="btn ghost" disabled={busy} onClick={() => { setReporting(false); setReason(""); setErr(""); }}>Cancel — undo</button><button className="btn" disabled={busy} onClick={report}>{busy ? "Reporting…" : "Report letter"}</button></div>
                  </>) : blocking ? (
                    <BlockConfirm who="this writer" busy={busy} err={err}
                      onCancel={() => { setBlocking(false); setErr(""); }} onConfirm={block} />
                  ) : (<>
                    <h2>Someone left this for you</h2><div className="quote">{pick.body}</div>
                    <Reactions letterId={pick.id} />
                    {pick.verifiedOnly && u && !u.verified
                      ? <p className="warn" role="status">The writer only accepts replies from verified emails. <button type="button" className="btn sm ghost" onClick={resendVerify}>Resend verification email</button></p>
                      : u && !u.verified && <p className="warn" role="status">Your email isn&apos;t verified yet — if sending asks you to verify, use the link in your inbox, or resend it from Settings.</p>}
                    <textarea ref={replyRef} autoFocus maxLength={280} aria-label="Your reply" aria-invalid={replyBad || undefined} className={replyBad ? "invalid" : undefined} placeholder="Write back (at least 5 characters)..." value={text} onChange={(e) => { setText(e.target.value); if (err) setErr(""); if (replyBad && e.target.value.trim().length >= 5) setReplyBad(false); }} />
                    <CharMeter value={text} />
                    <p className="err" role="alert">{err}</p>
                    <div className="row"><button className="btn ghost" disabled={busy} onClick={() => setPick(null)}>Put it back</button><button className="btn" disabled={busy} onClick={send}>{busy ? "Sending…" : "Send reply"}</button></div>
                    <div className="safety-row">
                      <button type="button" className="btn ghost" disabled={busy} onClick={hide}>Hide letter</button>
                      <button type="button" className="btn ghost" disabled={busy} onClick={() => { setReporting(true); setErr(""); }}>Report</button>
                      <button type="button" className="btn ghost" disabled={busy} onClick={() => { setBlocking(true); setErr(""); }}>Block writer</button>
                    </div>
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
