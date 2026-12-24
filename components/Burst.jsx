"use client";
import { motion } from "framer-motion";
import useCalm from "./useCalm";
export default function Burst({ emoji = "💛", n = 14 }) {
  const calm = useCalm();
  if (calm) return null;
  return (
    <div style={{ position: "absolute", left: "50%", top: "50%", pointerEvents: "none", zIndex: 9 }}>
      {Array.from({ length: n }).map((_, i) => {
        const a = (i / n) * 6.283, d = 70 + (i % 3) * 30;
        return (<motion.span key={i} style={{ position: "absolute", fontSize: 18 }} initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }}
          animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d, opacity: 0, scale: 1.3, rotate: i * 40 }} transition={{ duration: 1.1, ease: "easeOut" }}>{i % 2 ? emoji : "✨"}</motion.span>);
      })}
    </div>
  );
}
