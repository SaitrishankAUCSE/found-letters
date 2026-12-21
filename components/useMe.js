"use client";
import { useEffect, useState } from "react";
let cached = undefined, inflight = null, fetched = false;
const subs = new Set();
const notify = (v) => { cached = v; subs.forEach((fn) => fn(v)); };
try { const c = JSON.parse(localStorage.getItem("fl-me") || "null"); if (c && c.pen) cached = c; } catch {}
const fetchMe = (force) => {
  if (!force && inflight) return inflight;
  inflight = fetch("/api/me")
    .then((r) => r.json())
    .then((d) => { fetched = true; const user = d.user ?? null; try { user ? localStorage.setItem("fl-me", JSON.stringify(user)) : localStorage.removeItem("fl-me"); } catch {} notify(user); return user; })
    .catch(() => { fetched = true; notify(cached ?? null); return cached ?? null; })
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
    if (cached !== undefined) setU(cached);
    if (!fetched) fetchMe(false);
    return () => { subs.delete(setU); };
  }, []);
  return u;
}
