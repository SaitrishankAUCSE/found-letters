"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { dayKey, promptForDay, streakView } from "@/lib/prompt";

// Today's prompt card for the home page. The prompt depends on the reader's
// local date, so it is picked after mount; the card keeps its height while
// waiting, so nothing below it jumps. Signed-out readers see the prompt as
// inspiration with a join CTA; the streak line is signed-in only and always
// reflects real letters written.
export default function DailyPrompt({ user }) {
  const [today, setToday] = useState(null);
  useEffect(() => { setToday(dayKey()); }, []);
  const prompt = today ? promptForDay(today) : null;
  const streak = user && today ? streakView(user.streak, today) : null;
  const dateLabel = today
    ? new Date(today + "T12:00:00").toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })
    : "";
  return (
    <section className="panel prompt-card" aria-label="Today's writing prompt">
      <div className="prompt-main">
        <p className="prompt-eyebrow">✉️ Today&apos;s prompt{dateLabel ? ` · ${dateLabel}` : ""}</p>
        <p className="prompt-text">{prompt ? prompt.text : " "}</p>
        {streak && (
          <p className="prompt-streak" role="status">
            <span aria-hidden="true">{streak.todayDone ? "🔥" : "🌱"}</span> {streak.line}
          </p>
        )}
        {!user && user !== undefined && (
          <p className="sub prompt-note">One prompt a day, the same for everyone. Answer it with a letter to a stranger.</p>
        )}
      </div>
      <div className="row prompt-actions">
        {user ? (
          <Link className="btn sm" href="/write?prompt=1">{streak?.todayDone ? "Write another letter" : "Write with this prompt"}</Link>
        ) : user === null ? (
          <Link className="btn sm" href="/signup">Join to write yours</Link>
        ) : (
          <span className="btn sm prompt-wait" aria-hidden="true">Write with this prompt</span>
        )}
      </div>
    </section>
  );
}
