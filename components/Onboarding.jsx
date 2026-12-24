"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import useCalm from "./useCalm";
import { HERE_FOR, MOOD_LABELS, INTERESTS, STYLES, LIMITS, EMPTY_ONBOARDING, cleanOnboarding } from "@/lib/onboarding";
import { TAGS } from "@/lib/rules";

// Five tap-first questions. Every step can be left blank or skipped; the
// answers only tune which letters glow and what a kept person sees.
const STEPS = [
  { key: "hereFor", title: "What are you here for?", hint: "Pick up to three. This stays private.", options: HERE_FOR, max: LIMITS.hereFor },
  { key: "moods", title: "Which moods feel like yours?", hint: "Letters in these moods will glow in your sky.", options: TAGS.map((t) => [t, MOOD_LABELS[t]]), max: LIMITS.moods },
  { key: "interests", title: "What do you enjoy?", hint: "Pick up to six. Shown only to people you keep.", options: INTERESTS.map((i) => [i, i]), max: LIMITS.interests },
  { key: "style", title: "How do you write?", hint: "One is enough. Shown only to people you keep.", options: STYLES, single: true },
  { key: "line", title: "One line about you", hint: "Optional. Shown only after you both keep each other — no links or numbers." },
];
const DRAFT_KEY = "fl-onboarding-draft";

export default function Onboarding({ initial, onSave, onSkip, finishLabel = "Finish", savingLabel = "Saving…", skipLabel = "Skip for now" }) {
  const calm = useCalm();
  const [step, setStep] = useState(0);
  const [a, setA] = useState(() => ({ ...EMPTY_ONBOARDING, ...(initial || {}) }));
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const headRef = useRef(null);
  const first = useRef(true);

  // A half-finished set of answers survives a refresh or a failed save.
  useEffect(() => {
    if (initial && initial.done) return;
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (d && typeof d === "object") setA((p) => ({ ...p, ...d }));
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(a)); } catch {}
  }, [a]);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    headRef.current?.focus();
  }, [step]);

  const cur = STEPS[step];
  const last = step === STEPS.length - 1;
  const toggle = (key, value, max) => {
    setErr(""); setNote("");
    setA((p) => {
      const list = p[key] || [];
      if (list.includes(value)) return { ...p, [key]: list.filter((x) => x !== value) };
      if (list.length >= max) { setNote(`That's ${max} — tap one to swap it out.`); return p; }
      return { ...p, [key]: [...list, value] };
    });
  };
  async function finish() {
    if (busy) return;
    const { value, error } = cleanOnboarding(a);
    if (error) { setErr(error); return; }
    setBusy(true); setErr("");
    try {
      await onSave(value);
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
    } catch (e) {
      setErr(e?.message || "Couldn't save just now. Your answers are kept on this device — try again.");
      setBusy(false);
    }
  }
  const next = () => { setNote(""); setErr(""); if (last) finish(); else setStep(step + 1); };

  return (
    <div className="ob">
      <div className="ob-top">
        <span className="eyebrow">A few quick questions</span>
        <span className="ob-count" aria-label={`Step ${step + 1} of ${STEPS.length}`}>{step + 1} / {STEPS.length}</span>
      </div>
      <div className="ob-track" aria-hidden="true">
        <span className="ob-fill" style={{ transform: `scaleX(${(step + 1) / STEPS.length})` }} />
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={cur.key} initial={calm ? false : { opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={calm ? { opacity: 0 } : { opacity: 0, x: -14 }} transition={{ duration: calm ? 0 : 0.18, ease: "easeOut" }}>
          <h2 className="ob-title" tabIndex={-1} ref={headRef}>{cur.title}</h2>
          <p className="sub ob-hint">{cur.hint}</p>
          {cur.key === "line" ? (
            <>
              <input className={"ob-line" + (err ? " invalid" : "")} type="text" value={a.line} maxLength={LIMITS.line + 20}
                placeholder="e.g. Night owl, chai first, questions later."
                aria-label="One line about you" aria-invalid={err ? true : undefined}
                onChange={(e) => { setA({ ...a, line: e.target.value }); if (err) setErr(""); }} />
              <p className="fld-hint">{a.line.trim().length}/{LIMITS.line}</p>
            </>
          ) : (
            <div className="ob-opts" role={cur.single ? "radiogroup" : "group"} aria-label={cur.title}>
              {cur.options.map(([value, label]) => {
                const on = cur.single ? a.style === value : (a[cur.key] || []).includes(value);
                return (
                  <button key={value} type="button" role={cur.single ? "radio" : undefined} aria-checked={cur.single ? on : undefined}
                    aria-pressed={cur.single ? undefined : on} className={"chip ob-chip" + (on ? " on" : "")}
                    onClick={() => (cur.single ? (setA({ ...a, style: on ? "" : value }), setNote(""), setErr("")) : toggle(cur.key, value, cur.max))}>
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          )}
          {note && <p className="ob-note" role="status">{note}</p>}
        </motion.div>
      </AnimatePresence>
      {err && <p className="auth-err" role="alert">{err}</p>}
      <div className="row ob-actions">
        {step > 0 && <button type="button" className="btn ghost" disabled={busy} onClick={() => { setErr(""); setNote(""); setStep(step - 1); }}>Back</button>}
        <button type="button" className="btn" disabled={busy} onClick={next}>{busy ? savingLabel : last ? finishLabel : "Continue"}</button>
      </div>
      {onSkip && !busy && (
        <p className="ob-skip"><button type="button" className="linklike" onClick={() => onSkip(a)}>{skipLabel}</button></p>
      )}
    </div>
  );
}

// Shared save call: returns the server's message on failure so the flow can
// show it and keep the answers for a retry.
export async function saveOnboarding(answers) {
  const r = await fetch("/api/auth/onboarding", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(answers) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Couldn't save just now. Your answers are kept on this device — try again.");
  return d;
}
export async function dismissOnboarding() {
  try { await fetch("/api/auth/onboarding", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dismiss: true }) }); } catch {}
}
