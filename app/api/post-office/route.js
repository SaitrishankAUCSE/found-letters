import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { me } from "@/lib/auth";
export async function GET() {
  const u = await me();
  if (!u) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  const [r] = await q("select points,gold,awards from users where id=$1", [u.id]);
  return NextResponse.json({ points: r.points, gold: r.gold, awards: r.awards || {} });
}
