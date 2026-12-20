"use client";
import { useEffect, useState } from "react";
export const refreshPoints = () => typeof window !== "undefined" && window.dispatchEvent(new Event("fl-points"));
// Returns { points, gold, awards } for the signed-in user, or null while loading.
export default function usePoints(enabled) {
  const [s, setS] = useState(null);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    const load = () => fetch("/api/post-office").then((r) => (r.ok ? r.json() : null)).then((d) => live && d && setS(d)).catch(() => {});
    load();
    window.addEventListener("fl-points", load);
    return () => { live = false; window.removeEventListener("fl-points", load); };
  }, [enabled]);
  return s;
}
