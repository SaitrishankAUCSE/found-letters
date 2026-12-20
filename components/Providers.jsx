"use client";
import { useEffect } from "react";
import { MotionConfig } from "framer-motion";
import { applyPrefs } from "./prefs";
export default function Providers({ children }) {
  useEffect(() => { applyPrefs(); }, []);
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
