"use client";
import { useEffect, useState } from "react";
import { getPrefs } from "./prefs";
// Calm-motion preference (Settings): framer-motion JS animation ignores the
// html.calm CSS kill-switch, so read the pref and watch the class for changes.
// prefers-reduced-motion is handled by MotionConfig reducedMotion="user".
export default function useCalm() {
  const [calm, setCalm] = useState(false);
  useEffect(() => {
    const read = () => setCalm(getPrefs().calm || document.documentElement.classList.contains("calm"));
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  return calm;
}
