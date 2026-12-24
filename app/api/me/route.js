import { NextResponse } from "next/server";
import { me } from "@/lib/auth";
import { cleanNotifyPrefs } from "@/lib/notifications";
import { cleanStreak } from "@/lib/prompt";
import { cleanSafetyPrefs } from "@/lib/safety";
export async function GET() {
  const u = await me();
  return NextResponse.json({ user: u ? { pen: u.pen, emoji: u.emoji, verified: !!u.verified, onboarding: u.onboarding || null, notifyPrefs: cleanNotifyPrefs(u.notify_prefs), streak: cleanStreak(u.streak), safety: cleanSafetyPrefs(u.safety) } : null });
}
