"use client";
import { motion } from "framer-motion";
import useCalm from "@/components/useCalm";
// Page-open motion is transform-only and tiny: content is fully visible and
// clickable from the first paint, never faded or frozen. Calm: no motion.
export default function Template({ children }) {
  const calm = useCalm();
  if (calm) return <div>{children}</div>;
  return <motion.div initial={{ y: 4 }} animate={{ y: 0 }} transition={{ duration: 0.16, ease: "easeOut" }}>{children}</motion.div>;
}
