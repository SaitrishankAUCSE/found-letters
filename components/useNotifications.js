"use client";
import { useEffect, useState } from "react";
// Shared notification list for the bell badge and the notifications page.
// Realtime via Firestore onSnapshot when the Firebase backend is loaded;
// otherwise fetch + refresh on focus. State: null = loading, [] = none.
let cached = null, errCached = "", inflight = null, subscribed = false, unsub = null;
const subs = new Set();
const emit = () => subs.forEach((fn) => fn({ list: cached, error: errCached }));
const setList = (list, error = "") => { cached = list; errCached = error; emit(); };

const fetchList = (force) => {
  if (!force && inflight) return inflight;
  inflight = fetch("/api/notifications")
    .then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || "load"); return d.notifications || []; })
    .then((list) => { setList(list); return list; })
    .catch((e) => { if (cached === null) setList([], e.message === "load" ? "Couldn't load notifications. Please try again." : e.message); return cached || []; })
    .finally(() => { inflight = null; });
  return inflight;
};

const subscribe = () => {
  if (subscribed || typeof window === "undefined") return;
  const fn = window.__flSubscribeNotifications;
  if (!fn) { setTimeout(subscribe, 600); return; } // Firebase chunk still loading; fetch covers us meanwhile
  subscribed = true;
  unsub = fn((list, err) => {
    if (list) setList(list);
    else if (err) { subscribed = false; fetchList(true); } // rules/index not live yet: honest fetch fallback
  });
};

export const refreshNotifications = () => { if (typeof window !== "undefined") fetchList(true); };

const post = (body) => fetch("/api/notifications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
  .then(async (r) => ({ ok: r.ok, data: await r.json().catch(() => ({})) }));

export async function markNotificationRead(id) {
  if (cached) setList(cached.map((n) => (n.id === id && !n.readAt ? { ...n, readAt: Date.now() } : n)), errCached);
  const r = await post({ action: "read", id }).catch(() => ({ ok: false }));
  if (!r.ok) fetchList(true);
  return r.ok;
}
export async function markAllNotificationsRead() {
  if (cached) setList(cached.map((n) => (n.readAt ? n : { ...n, readAt: Date.now() })), errCached);
  const r = await post({ action: "readAll" }).catch(() => ({ ok: false, data: {} }));
  if (!r.ok) fetchList(true);
  return r;
}

export default function useNotifications(enabled) {
  const [s, setS] = useState({ list: enabled ? cached : [], error: "" });
  useEffect(() => {
    if (!enabled) {
      // Signed out / switching account: drop the previous person's list and
      // listener so nothing of theirs can flash for the next account.
      cached = null; errCached = ""; subscribed = false;
      if (unsub) { try { unsub(); } catch {} unsub = null; }
      setS({ list: [], error: "" }); return;
    }
    subs.add(setS);
    setS({ list: cached, error: errCached });
    if (cached === null) fetchList(false);
    subscribe();
    const onFocus = () => fetchList(true);
    window.addEventListener("focus", onFocus);
    return () => { subs.delete(setS); window.removeEventListener("focus", onFocus); };
  }, [enabled]);
  return s;
}
