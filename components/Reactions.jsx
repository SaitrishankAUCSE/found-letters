"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import useCalm from "./useCalm";
import { REACTIONS, applyReaction, emptyCounts, totalReactions } from "@/lib/reactions";

// Quiet reactions under a letter. Counts are real (aggregated from one doc
// per person); the writer sees numbers only, never who reacted.
// readOnly: own letter / summary view — counts show, taps explain why not.
export default function Reactions({ letterId, readOnly = false, initial = null, quiet = false }) {
  const calm = useCalm();
  const [state, setState] = useState(initial ? { counts: { ...emptyCounts(), ...initial.counts }, mine: initial.mine || "" } : null);
  const [unavailable, setUnavailable] = useState("");
  const [err, setErr] = useState("");
  const busy = useRef(false);

  const load = useCallback(() => {
    fetch(`/api/letters/${encodeURIComponent(letterId)}/reactions`)
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || "Reactions aren't switched on yet.");
        setUnavailable("");
        setState({ counts: { ...emptyCounts(), ...d.counts }, mine: d.mine || "" });
      })
      .catch((e) => setUnavailable(e.message || "Reactions aren't switched on yet."));
  }, [letterId]);
  useEffect(() => {
    if (initial) setState({ counts: { ...emptyCounts(), ...initial.counts }, mine: initial.mine || "" });
    else load();
  }, [initial, load]);

  async function tap(type) {
    if (readOnly) { setErr("These are reactions to your letter — you can't react to your own."); return; }
    if (busy.current || !state) return;
    const prev = state, next = applyReaction(state, type);
    setState(next); setErr(""); busy.current = true; // optimistic, rolled back below
    try {
      const r = await fetch(`/api/letters/${encodeURIComponent(letterId)}/react`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setState(prev); setErr(d.error || "Couldn't react just now. Please try again."); return; }
      if (d.counts) setState({ counts: { ...emptyCounts(), ...d.counts }, mine: d.mine || "" });
    } catch { setState(prev); setErr("Couldn't react just now. Check your connection."); }
    finally { busy.current = false; }
  }

  if (unavailable) return quiet ? null : <p className="sub react-note" role="status">{unavailable}</p>;
  if (!state) return <div className="react-row" aria-busy="true" aria-label="Loading reactions"><span className="skeleton react-skel" /></div>;
  if (quiet && readOnly && totalReactions(state.counts) === 0) return null;

  return (
    <div className="react-wrap">
      <div className="react-row" role="group" aria-label={readOnly ? "Reactions to this letter" : "React to this letter"}>
        {REACTIONS.map(([k, icon, label]) => {
          const on = state.mine === k, n = state.counts[k] || 0;
          return (
            <motion.button key={k} type="button" className={"react-btn" + (on ? " on" : "")}
              aria-pressed={readOnly ? undefined : on}
              aria-label={`${label}${n ? `, ${n} ${n === 1 ? "person" : "people"}` : ""}${on ? ", your reaction — tap to remove" : ""}`}
              whileTap={calm || readOnly ? undefined : { scale: 0.9 }}
              onClick={() => tap(k)}>
              <motion.span key={n} className="react-icon" aria-hidden="true"
                initial={calm ? false : { scale: 1.45 }} animate={{ scale: 1 }}
                transition={calm ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 18 }}>{icon}</motion.span>
              <span className="react-label">{label}</span>
              <span className="react-count" aria-hidden="true">{n}</span>
            </motion.button>
          );
        })}
      </div>
      {err && <p className="err react-err" role="alert">{err}</p>}
    </div>
  );
}
