"use client";
import { useEffect, useState } from "react";
let cached = null, inflight = null;
const subs = new Set();
const notify = (v) => { cached = v; subs.forEach((fn) => fn(v)); };
const fetchPts = (force) => {
  if (!force && inflight) return inflight;
  inflight = fetch("/api/post-office")
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => { if (d) notify(d); return d; })
    .catch(() => null)
    .finally(() => { inflight = null; });
  return inflight;
};
export const refreshPoints = () => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("fl-points"));
  fetchPts(true);
};
// Returns { points, gold, awards } for the signed-in user, or null while loading.
export default function usePoints(enabled) {
  const [s, setS] = useState(enabled ? cached : null);
  useEffect(() => {
    if (!enabled) { cached = null; setS(null); return; }
    subs.add(setS);
    if (!cached) fetchPts(false);
    else setS(cached);
    return () => { subs.delete(setS); };
  }, [enabled]);
  return s;
}
