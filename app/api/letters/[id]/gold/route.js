import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { me } from "@/lib/auth";
// Gold lasts 3 days. After that the letter returns to normal and can be re-gilded with another Gold Stamp.
export async function POST(req, { params }) {
  const u = await me();
  if (!u) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  const id = Number(params.id);
  const [spent] = await q("update users set gold=gold-1 where id=$1 and gold>0 returning id", [u.id]);
  if (!spent) return NextResponse.json({ error: "You have no Gold Stamps yet. Buy one in the Post Office." }, { status: 402 });
  const [l] = await q(
    `update letters set gold=true, gold_until=now()+interval '3 days'
     where id=$1 and author=$2 and claimer is null and not removed and (gold=false or gold_until<=now()) returning id`, [id, u.id]);
  if (!l) {
    await q("update users set gold=gold+1 where id=$1", [u.id]); // refund
    return NextResponse.json({ error: "This letter can't take gold right now. It may be claimed or already gold." }, { status: 409 });
  }
  return NextResponse.json({ ok: 1 });
}
