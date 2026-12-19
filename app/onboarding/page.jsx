"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { TAGS } from "@/components/Sky";
import useMe, { refreshMe } from "@/components/useMe";

const EMOJI = ["🦊", "🐙", "🌵", "🪁", "🍋", "🦉", "🌙", "🐝"];
const GENDERS = ["Prefer not to say", "Woman", "Man", "Non-binary", "Other"];
const TIMES = ["Early morning", "Afternoon", "Late night", "Whenever it hits"];

export default function Onboarding() {
  const u = useMe(), router = useRouter();
  const [pen, setPen] = useState("");
  const [emoji, setEmoji] = useState(EMOJI[0]);
  const [age, setAge] = useState("");
  const [gender, setGender] = useState(GENDERS[0]);
  const [moods, setMoods] = useState(["kind", "funny"]);
  const [vibe, setVibe] = useState("");
  const [writeTime, setWriteTime] = useState(TIMES[3]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (u === null) router.replace("/login");
    if (u) {
      setPen(u.pen || "");
      setEmoji(u.emoji || EMOJI[0]);
      if (u.age) setAge(String(u.age));
      if (u.gender) setGender(u.gender);
      if (Array.isArray(u.moods) && u.moods.length) setMoods(u.moods);
      if (u.vibe) setVibe(u.vibe);
      if (u.writeTime) setWriteTime(u.writeTime);
    }
  }, [u, router]);

  const toggleMood = (k) => {
    setMoods((prev) => prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]);
  };

  async function submit(e) {
    e.preventDefault();
    setErr("");
    const ageNum = Number(age);
    if (!age || !Number.isInteger(ageNum)) return setErr("Please enter your age.");
    if (ageNum < 18) return setErr("You must be 18 or older to use Found Letters.");
    if (!moods.length) return setErr("Pick at least one mood you enjoy reading.");
    setBusy(true);
    const r = await fetch("/api/auth/onboard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pen, emoji, age: ageNum, gender, moods, vibe, writeTime }),
    });
    const d = await r.json().catch(() => ({}));
    if (r.ok) {
      refreshMe();
      router.push("/sky");
    } else {
      setErr(d.error || "Couldn't save your preferences.");
      setBusy(false);
    }
  }

  if (!u) return null;

  return (
    <div className="wrap">
      <motion.form
        className="panel"
        style={{ maxWidth: 520, margin: "24px auto 40px" }}
        onSubmit={submit}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h2>Make the sky yours</h2>
        <p className="sub">
          A few quick questions to match you with letters that feel like yours. Letters stay anonymous — your pen name only appears when you both press <b>Keep each other</b>.
        </p>

        <div
          style={{
            margin: "14px 0 6px",
            padding: "12px 14px",
            borderRadius: 12,
            border: "1px solid var(--line)",
            background: moods.length ? (TAGS[moods[0]] || TAGS.kind)[1] : "#fffdf8",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: "1.6rem" }}>{emoji}</span>
            <div>
              <div style={{ fontWeight: 600, fontSize: ".95rem" }}>{pen.trim() || "your_pen_name"}</div>
              <div style={{ fontSize: ".78rem", opacity: 0.7 }}>{vibe.trim() || writeTime}</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 4 }}>
            {moods.map((m) => (
              <span key={m} style={{ fontSize: ".68rem", background: "rgba(255,255,255,.75)", padding: "2px 8px", borderRadius: 999 }}>
                {(TAGS[m] || TAGS.random)[0]}
              </span>
            ))}
          </div>
        </div>

        <label className="sub" style={{ display: "block", marginTop: 14, fontSize: ".9rem" }}>Username (pen name)</label>
        <input maxLength={16} placeholder="3 to 16 letters, numbers or _" value={pen} onChange={(e) => setPen(e.target.value)} />

        <label className="sub" style={{ display: "block", marginTop: 6, fontSize: ".9rem" }}>Your icon</label>
        <div className="emojis">
          {EMOJI.map((e) => (
            <button type="button" key={e} className={"emoji" + (emoji === e ? " on" : "")} onClick={() => setEmoji(e)}>{e}</button>
          ))}
        </div>

        <div className="split" style={{ gap: 12, gridTemplateColumns: "1fr 1fr" }}>
          <div>
            <label className="sub" style={{ display: "block", fontSize: ".9rem" }}>Age (18+ only)</label>
            <input type="number" min="1" max="120" placeholder="e.g. 22" value={age} onChange={(e) => setAge(e.target.value)} style={{ width: "100%", font: "inherit", padding: "12px 14px", border: "1px solid #e6e6e6", borderRadius: 12, margin: "6px 0 10px", background: "#fff", color: "var(--ink)", outline: 0 }} />
          </div>
          <div>
            <label className="sub" style={{ display: "block", fontSize: ".9rem" }}>Gender</label>
            <select value={gender} onChange={(e) => setGender(e.target.value)} style={{ width: "100%", font: "inherit", padding: "12px 14px", border: "1px solid #e6e6e6", borderRadius: 12, margin: "6px 0 10px", background: "#fff", color: "var(--ink)", outline: 0 }}>
              {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
        </div>

        <label className="sub" style={{ display: "block", marginTop: 6, fontSize: ".9rem" }}>Which letters should glow for you?</label>
        <div className="chips">
          {Object.entries(TAGS).map(([k, [label, color]]) => {
            const on = moods.includes(k);
            return (
              <button
                type="button"
                key={k}
                className={"chip" + (on ? " on" : "")}
                style={on ? { background: "var(--ink)", color: "#fff", borderColor: "var(--ink)" } : { background: color, borderColor: "transparent" }}
                onClick={() => toggleMood(k)}
              >
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <label className="sub" style={{ display: "block", marginTop: 10, fontSize: ".9rem" }}>When do you usually write?</label>
        <div className="chips">
          {TIMES.map((t) => (
            <button
              type="button"
              key={t}
              className={"chip" + (writeTime === t ? " on" : "")}
              style={writeTime === t ? { background: "var(--ink)", color: "#fff", borderColor: "var(--ink)" } : undefined}
              onClick={() => setWriteTime(t)}
            >
              <span>{t}</span>
            </button>
          ))}
        </div>

        <label className="sub" style={{ display: "block", marginTop: 10, fontSize: ".9rem" }}>One line about what you love writing about (optional)</label>
        <textarea maxLength={120} style={{ minHeight: 74 }} placeholder="Late-night thoughts, small kindnesses, weird train rides..." value={vibe} onChange={(e) => setVibe(e.target.value)} />
        <div className="sub" style={{ textAlign: "right", fontSize: ".8rem", marginTop: -6 }}>{vibe.length}/120</div>

        <p className="err">{err}</p>
        <button className="btn" style={{ width: "100%", marginTop: 4 }} disabled={busy}>Enter the sky</button>
      </motion.form>
    </div>
  );
}
