"use client";
// Live writing feedback: progress bar (transform only, no layout shift) plus
// a short hint so people know when their letter/reply is ready to send.
export default function CharMeter({ value, max = 280, min = 5 }) {
  const n = value.trim().length;
  const pct = Math.min(1, value.length / max);
  const state = value.length >= max ? "full" : value.length >= max - 40 ? "near" : n >= min ? "ready" : "";
  const hint = value.length >= max ? "That's the full letter — ready to send ✓"
    : n >= min ? "Ready to send ✓"
    : n > 0 ? `Write ${min - n} more character${min - n === 1 ? "" : "s"} to send`
    : `At least ${min} characters`;
  return (
    <div className="char-meter" aria-hidden="true">
      <span className="char-hint">{hint}</span>
      <span className="char-track"><span className={"char-fill " + state} style={{ transform: `scaleX(${pct})` }} /></span>
      <span className="char-count">{value.length}/{max}</span>
    </div>
  );
}
