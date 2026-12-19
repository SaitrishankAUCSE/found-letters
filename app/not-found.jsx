"use client";
import Link from "next/link";
import { motion } from "framer-motion";
export default function NotFound() {
  return (
    <div className="wrap" style={{ textAlign: "center", padding: "60px 0" }}>
      <motion.div style={{ fontSize: 72 }} animate={{ rotate: [-12, 12, -12], y: [0, -12, 0] }} transition={{ repeat: Infinity, duration: 3 }}>✉️</motion.div>
      <h1>This letter got lost.</h1><p className="sub">The page you're looking for isn't here.</p><Link className="btn" href="/sky">Back to the sky</Link>
    </div>
  );
}
