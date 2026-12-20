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
        initial={landing ? { opacity: 0, x: -240, y: 260, scale: 1.32, rotate: -22 } : { opacity: 0, scale: 0.4, y: 40 }}
        animate={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
        transition={landing ? { type: "spring", stiffness: 78, damping: 12, mass: 0.9 } : { type: "spring", delay: i * 0.05, stiffness: 120, damping: 14 }}>
        <motion.div className={"paper" + (gold ? " gold" : landing ? " landing" : l.score >= 3 ? " match" : "")} style={gold ? undefined : { background: l.t[1] }}
          animate={{ y: [0, -9, 0], rotate: [l.rot, -l.rot, l.rot] }} transition={{ repeat: Infinity, duration: l.dur, ease: "easeInOut" }}>
          {gold && (<>
            <span className="sparks" aria-hidden>{[0, 1, 2, 3, 4, 5].map((k) => <i key={k} style={{ "--k": k }} />)}</span>
            <span className="crown">PREMIUM</span>
          </>)}
          <p>{l.body}</p>
          <small>{gold ? `✦ Gold · ${fmtLeft((l.goldUntil || 0) - Date.now())} left` : l.t[0]}{l.mine ? " · yours" : ""}</small>
          {landing && <span className="pill">Just landed</span>}
          {!gold && !landing && l.score >= 3 && <span className="pill">✨ Feels like you</span>}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
export default function Sky({ letters, onPick, compact, landId, max }) {
  const rx = useMotionValue(0), ry = useMotionValue(0);
  const mx = useSpring(rx, { stiffness: 60, damping: 20 }), my = useSpring(ry, { stiffness: 60, damping: 20 });
  const sorted = [...letters].sort((a, b) => (b.gold ? 1 : 0) - (a.gold ? 1 : 0));
  const items = sorted.slice(0, max || (compact ? 8 : 40)).map((l) => {
    const r = rng(l.id + 7);
    return { ...l, x: r(), y: r(), z: r(), rot: (r() - 0.5) * 8, dur: 5 + r() * 4, t: TAGS[l.tag] || TAGS.random };
  });
  const by = {}, lines = [];
  items.filter((l) => !l.gold).forEach((i) => (by[i.tag] = by[i.tag] || []).push(i));
  Object.values(by).forEach((g) => { g.sort((a, b) => a.x - b.x); for (let i = 1; i < g.length; i++) lines.push([g[i - 1], g[i]]); });
  const px = (i) => 7 + i.x * 86, py = (i) => 8 + i.y * 76;
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(); rx.set(((e.clientX - r.left) / r.width) * 2 - 1); ry.set(((e.clientY - r.top) / r.height) * 2 - 1); };
  return (
    <div className={"sky" + (compact ? " compact" : "")} onPointerMove={move} onPointerLeave={() => { rx.set(0); ry.set(0); }}>
      <div className="aurora" />
      {Array.from({ length: 34 }).map((_, i) => (<span key={i} className="star" style={{ left: (i * 37) % 100 + "%", top: (i * 53) % 100 + "%", animationDelay: i * 0.3 + "s" }} />))}
      <svg className="lines" viewBox="0 0 100 100" preserveAspectRatio="none">
        {lines.map(([a, b], i) => (<motion.line key={a.id + "-" + b.id} x1={px(a)} y1={py(a)} x2={px(b)} y2={py(b)} stroke="#d8bfae" strokeWidth=".3"
          strokeDasharray="1 1" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.5, delay: i * 0.1 }} />))}
      </svg>
      {items.map((l, i) => (<Letter key={l.id} l={l} i={i} mx={mx} my={my} onPick={onPick} canDrag={!compact} landing={!!landId && String(l.id) === String(landId)} />))}
      {!items.length && <p className="sub" style={{ textAlign: "center", paddingTop: "22%" }}>The sky is quiet. Be the first to send a letter.</p>}
    </div>
  );
}
