"use client";
import { motion } from "framer-motion";
// Keep page-open motion barely-there: content is readable/clickable instantly,
// no fade-freeze on navigation.
export default function Template({ children }) {
  return <motion.div initial={{ opacity: 0.35 }} animate={{ opacity: 1 }} transition={{ duration: 0.14, ease: "easeOut" }}>{children}</motion.div>;
}
