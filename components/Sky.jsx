"use client";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
export const TAGS = { kind: ["Kind", "#dff3e4"], funny: ["Funny", "#fff7c2"], random: ["Random", "#dce9fb"], advice: ["Advice", "#efe1fb"], lonely: ["Lonely", "#ffe1d6"] };
export function fmtLeft(ms) {
  if (ms <= 0) return "ended";
  const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), m = Math.floor((ms % 36e5) / 6e4);
  return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`;
}
const hashId = (id) => {
  if (typeof id === "number" && Number.isFinite(id)) return id;
  let h = 2166136261;
  const s = String(id || "");
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
const rng = (id) => { let x = (Math.imul(hashId(id), 2654435761)) >>> 0; return () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296); };
function Letter({ l, i, mx, my, onPick, canDrag, landing }) {
  const d = 0.3 + l.z * 0.7, gold = !!l.gold;
  const px = useTransform(mx, (v) => v * -24 * d), py = useTransform(my, (v) => v * -18 * d);
  return (
    <motion.div className={"ltr" + (gold ? " ltr-gold" : "")}
      style={{ left: `calc((100% - min(150px,38vw))*${l.x.toFixed(3)})`, top: `calc((100% - 120px)*${l.y.toFixed(3)})`, x: px, y: py, zIndex: landing ? 35 : gold ? 25 : Math.round(d * 10) }}>
      <motion.div drag={canDrag} dragMomentum={false} dragElastic={0.2} whileHover={{ scale: 1.1, zIndex: 30 }} whileDrag={{ scale: 1.15, rotate: 3, zIndex: 40 }}
        onTap={() => onPick && onPick(l)}
        role="button" tabIndex={0} aria-label={`${gold ? "Premium letter" : "Letter"}, ${l.t[0]}: ${String(l.body).slice(0, 90)}`}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick && onPick(l); } }}
        initial={landing ? { opacity: 0, x: -240, y: 260, scale: 1.32, rotate: -22 } : { opacity: 0, scale: 0.4, y: 40 }}
        animate={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
        transition={landing ? { type: "spring", stiffness: 78, damping: 12, mass: 0.9 } : { type: "spring", delay: i * 0.05, stiffness: 120, damping: 14 }}>
        <motion.div className={"paper" + (gold ? " gold" : landing ? " landing" : l.score >= 3 ? " match" : "")} style={gold ? undefined : { background: l.t[1] }}
          animate={{ y: [0, -9, 0], rotate: [l.rot, -l.rot, l.rot] }} transition={{ repeat: Infinity, duration: l.dur, ease: "easeInOut" }}>
          {gold && (<>
            <span className="sparks" aria-hidden>{[0, 1, 2, 3].map((k) => <i key={k} style={{ "--k": k }} />)}</span>
            <span className="crown">✦ Featured</span>
          </>)}
          <p>{l.body}</p>
          <small>{gold ? `Gold · ${fmtLeft((l.goldUntil || 0) - Date.now())} left` : l.t[0]}{l.mine ? " · yours" : ""}</small>
          {landing && <span className="pill">Just landed</span>}
          {!gold && !landing && l.score >= 3 && <span className="pill">Feels like you</span>}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
// Organic "clumsy tree canopy" placement: letters spread across a wide rounded crown
// with staggered rows and gentle jitter so almost every card is readable without touching.
function treeLayout(items) {
  const n = items.length;
  if (!n) return [];
  const rows = [];
  // Build tree-like row widths: narrower crown top, wide middle canopy, gently tapered base.
  const shape = n <= 6 ? [2, 3, 1] : n <= 12 ? [2, 4, 4, 2] : n <= 20 ? [3, 4, 5, 4, 4] : [3, 5, 6, 6, 5, 5];
  let idx = 0, sIdx = 0;
  while (idx < n) {
    const cap = shape[sIdx] || 5;
    rows.push(items.slice(idx, idx + cap));
    idx += cap;
    sIdx++;
  }
  const out = [];
  const totalRows = rows.length;
  rows.forEach((row, ri) => {
    const count = row.length;
    const bandY = totalRows === 1 ? 0.35 : 0.04 + (ri / (totalRows - 1)) * 0.78;
    const rowWidth = Math.min(0.96, 0.42 + (count / 6) * 0.56);
    const leftPad = (1 - rowWidth) / 2;
    row.forEach((l, ci) => {
      const r = rng(l.id + 13);
      const baseX = count === 1 ? 0.5 : leftPad + (ci / (count - 1)) * rowWidth;
      const jitterX = (r() - 0.5) * 0.055;
      const jitterY = (r() - 0.5) * 0.055 + (ri % 2 === 1 ? 0.014 : -0.008);
      const x = Math.max(0.01, Math.min(0.98, baseX + jitterX));
      const y = Math.max(0.02, Math.min(0.88, bandY + jitterY));
      out.push({ ...l, x, y, z: r(), rot: (r() - 0.5) * 7.5, dur: 5.5 + r() * 3.8, t: TAGS[l.tag] || TAGS.random });
    });
  });
  return out;
}
export default function Sky({ letters, onPick, compact, landId, max, emptyText }) {
  const rx = useMotionValue(0), ry = useMotionValue(0);
  const mx = useSpring(rx, { stiffness: 60, damping: 20 }), my = useSpring(ry, { stiffness: 60, damping: 20 });
  const sorted = [...letters].sort((a, b) => (b.gold ? 1 : 0) - (a.gold ? 1 : 0));
  const items = treeLayout(sorted.slice(0, max || (compact ? 12 : 40)));
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(); rx.set(((e.clientX - r.left) / r.width) * 2 - 1); ry.set(((e.clientY - r.top) / r.height) * 2 - 1); };
  const px = (i) => 7 + i.x * 86, py = (i) => 8 + i.y * 78;
  return (
    <div className={"sky" + (compact ? " compact" : "") + (items.length > 14 ? " sky-tall" : "")} onPointerMove={move} onPointerLeave={() => { rx.set(0); ry.set(0); }}>
      <div className="aurora" />
      {Array.from({ length: 30 }).map((_, i) => (<span key={i} className="star" style={{ left: (i * 37) % 100 + "%", top: (i * 53) % 100 + "%", animationDelay: i * 0.3 + "s" }} />))}
      <svg className="lines tree-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M50 100 C49 84, 51 70, 50 54 C49 40, 51 28, 50 14" fill="none" stroke="#dccab8" strokeWidth=".55" strokeLinecap="round" opacity=".65" />
        <path d="M50 68 C38 62, 26 56, 16 52" fill="none" stroke="#e2d3c4" strokeWidth=".35" strokeLinecap="round" opacity=".6" />
        <path d="M50 64 C62 58, 74 53, 85 49" fill="none" stroke="#e2d3c4" strokeWidth=".35" strokeLinecap="round" opacity=".6" />
        <path d="M50 48 C37 41, 27 36, 18 30" fill="none" stroke="#e2d3c4" strokeWidth=".32" strokeLinecap="round" opacity=".55" />
        <path d="M50 44 C63 38, 73 33, 83 28" fill="none" stroke="#e2d3c4" strokeWidth=".32" strokeLinecap="round" opacity=".55" />
        <path d="M50 28 C41 22, 34 18, 28 14" fill="none" stroke="#e5d7c9" strokeWidth=".26" strokeLinecap="round" opacity=".5" />
        <path d="M50 26 C59 21, 66 17, 73 13" fill="none" stroke="#e5d7c9" strokeWidth=".26" strokeLinecap="round" opacity=".5" />
        {items.slice(0, 18).map((a, i) => (
          <motion.line key={a.id} x1={50} y1={Math.min(92, py(a) + 18)} x2={px(a)} y2={py(a)} stroke="#dfc9b5" strokeWidth=".2"
            strokeDasharray="1.2 1.2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, delay: i * 0.04 }} />
        ))}
      </svg>
      {items.map((l, i) => (<Letter key={l.id} l={l} i={i} mx={mx} my={my} onPick={onPick} canDrag={!compact} landing={!!landId && String(l.id) === String(landId)} />))}
      {!items.length && <p className="sub" style={{ textAlign: "center", paddingTop: "22%" }}>{emptyText || "The sky is quiet. Be the first to send a letter."}</p>}
    </div>
  );
}
