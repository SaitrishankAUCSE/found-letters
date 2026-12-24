import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { me } from "@/lib/auth";
import { sortNotifications } from "@/lib/notifications";
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

// Legacy Postgres shape of the same centre the Firebase backend serves:
// one row per recipient + letter + type, words rendered client-side.
export async function GET() {
  const u = await me();
  if (!u) return bad("Please log in.", 401);
  try {
    const rows = await q(
      "select id,letter as \"letterId\",type,extract(epoch from created_at)*1000 as \"createdAt\",extract(epoch from read_at)*1000 as \"readAt\" from notifications where recipient=$1 order by created_at desc limit 50",
      [u.id]);
    return NextResponse.json({ notifications: sortNotifications(rows.map((r) => ({ ...r, id: String(r.id), letterId: String(r.letterId), createdAt: Number(r.createdAt), readAt: r.readAt ? Number(r.readAt) : null })), null) });
  } catch { return bad("Notifications aren't switched on yet.", 500); }
}

export async function POST(req) {
  const u = await me();
  if (!u) return bad("Please log in.", 401);
  const b = await req.json().catch(() => ({}));
  try {
    if (b.action === "readAll") await q("update notifications set read_at=now() where recipient=$1 and read_at is null", [u.id]);
    else if (b.action === "read" && b.id) await q("update notifications set read_at=now() where recipient=$1 and id=$2", [u.id, Number(b.id) || 0]);
    else return bad("Not found", 404);
  } catch { return bad("Notifications aren't switched on yet.", 500); }
  return NextResponse.json({ ok: 1 });
}
