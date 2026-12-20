import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { me } from "@/lib/auth";
const AMOUNT = { guess: 5, match: 5, six: 4 };
const today = () => new Date().toISOString().slice(0, 10);
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });
export async function POST(req, { params }) {
  const u = await me();
  if (!u) return bad("Please log in.", 401);
  const b = await req.json().catch(() => ({}));
  if (params.action === "award") {
    const amt = AMOUNT[b.game];
    if (!amt) return bad("Unknown game.");
    const [r] = await q(
      `update users set points=points+$2,
         awards=jsonb_set(coalesce(awards,'{}'::jsonb), array[$3::text], to_jsonb($4::text))
       where id=$1 and coalesce(awards->>$3::text,'') <> $4::text returning points`,
      [u.id, amt, b.game, today()]);
    if (!r) return bad("You already earned this today. Come back tomorrow.", 409);
    return NextResponse.json({ ok: 1 });
  }
  if (params.action === "buy-gold") {
    const [r] = await q("update users set points=points-100, gold=gold+1 where id=$1 and points>=100 returning gold", [u.id]);
    if (!r) return bad("You need 100 Stamps for a Gold Stamp.");
    return NextResponse.json({ ok: 1 });
  }
  return bad("Not found", 404);
}
