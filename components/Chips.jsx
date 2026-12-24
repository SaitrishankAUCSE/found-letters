"use client";
import { motion } from "framer-motion";
import useCalm from "./useCalm";
export default function Chips({ options, value, onChange, id, children }) {
  const calm = useCalm();
  return (
    <div className="chips">
      {options.map(([k, label]) => (
        <button key={k} type="button" className={"chip" + (value === k ? " on" : "")} aria-pressed={value === k} onClick={() => onChange(k)}>
          {value === k && (calm ? <span className="chipbg" /> : <motion.span layoutId={"chipbg-" + id} className="chipbg" transition={{ type: "spring", stiffness: 500, damping: 34 }} />)}
          <span>{label}</span>
        </button>
      ))}
      {children}
    </div>
  );
}
