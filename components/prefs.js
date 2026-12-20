"use client";
// Comfort settings kept on this device. Storage is wrapped so it never breaks the page.
const KEY = "fl-prefs";
const DEF = { calm: false, large: false, compact: false };
export function getPrefs() {
  try { return { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return { ...DEF }; }
}
export function applyPrefs(p = getPrefs()) {
  if (typeof document === "undefined") return;
  const c = document.documentElement.classList;
  c.toggle("calm", !!p.calm); c.toggle("large", !!p.large); c.toggle("compact", !!p.compact);
}
export function setPrefs(p) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {}
  applyPrefs(p);
}
