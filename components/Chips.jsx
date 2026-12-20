"use client";
import { motion } from "framer-motion";
export default function Chips({ options, value, onChange, id, children }) {
  return (
    <div className="chips">
      {options.map(([k, label]) => (
        <button key={k} type="button" className={"chip" + (value === k ? " on" : "")} aria-pressed={value === k} onClick={() => onChange(k)}>
          {value === k && <motion.span layoutId={"chipbg-" + id} className="chipbg" transition={{ type: "spring", stiffness: 400, damping: 30 }} />}
          <span>{label}</span>
        </button>
      ))}
      {children}
    </div>
  );
}
