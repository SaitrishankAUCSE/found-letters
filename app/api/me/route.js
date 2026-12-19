import { NextResponse } from "next/server";
import { me, isAdmin } from "@/lib/auth";
export async function GET() {
  const u = await me();
  return NextResponse.json({ user: u ? { pen: u.pen, emoji: u.emoji, verified: !!u.verified, admin: isAdmin(u) } : null });
}
