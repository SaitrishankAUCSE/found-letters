"use client";
import { useEffect, useState } from "react";
let cached = undefined, inflight = null;
const subs = new Set();
const notify = (v) => { cached = v; subs.forEach((fn) => fn(v)); };
const fetchMe = (force) => {
  if (!force && inflight) return inflight;
  inflight = fetch("/api/me")
    .then((r) => r.json())
    .then((d) => { notify(d.user ?? null); return d.user ?? null; })
    .catch(() => { notify(null); return null; })
    .finally(() => { inflight = null; });
  return inflight;
};
export const refreshMe = () => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("fl-auth"));
  fetchMe(true);
};
// undefined = loading, null = logged out
export default function useMe() {
  const [u, setU] = useState(cached);
  useEffect(() => {
    subs.add(setU);
    if (cached === undefined) fetchMe(false);
    else setU(cached);
    return () => { subs.delete(setU); };
  }, []);
  return u;
}
