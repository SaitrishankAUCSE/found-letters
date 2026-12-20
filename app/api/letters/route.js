import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { me, needsVerify } from "@/lib/auth";
import { TAGS, checkText } from "@/lib/rules";
const words = (t) => new Set(t.toLowerCase().match(/[a-z]{5,}/g) || []);
export async function GET(req) {
  const u = await me();
  const tag = new URL(req.url).searchParams.get("tag");
  const useTag = TAGS.includes(tag);
  const rows = await q(
    `select l.id,l.body,l.tag,(l.gold and coalesce(l.gold_until,'-infinity'::timestamptz)>now()) as gold,l.gold_until as "goldUntil",l.created_at as at,(l.author=$1) as mine from letters l
     where l.claimer is null and not l.removed and not coalesce(l.evergreen,false) and l.created_at>now()-interval '7 days'
     and (select count(*) from reports r where r.letter=l.id)<3 ${useTag ? "and l.tag=$2" : ""}
     order by (l.gold and coalesce(l.gold_until,'-infinity'::timestamptz)>now()) desc, l.created_at desc limit 80`, useTag ? [u?.id || 0, tag] : [u?.id || 0]);
  let tagN = {}, mine = new Set();
  if (u) {
    for (const r of await q("select body,tag from letters where author=$1 or claimer=$1 order by created_at desc limit 30", [u.id])) {
      tagN[r.tag] = (tagN[r.tag] || 0) + 1; words(r.body).forEach((w) => mine.add(w));
    }
  }
  const letters = rows.map((r) => {
    let score = (tagN[r.tag] || 0) * 2;
    words(r.body).forEach((w) => { if (mine.has(w)) score++; });
    return { ...r, score: r.mine ? 0 : score };
  });
  return NextResponse.json({ letters });
}
export async function POST(req) {
  const u = await me();
  if (!u) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  if (needsVerify(u)) return NextResponse.json({ error: "Please verify your email first. Check your inbox." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const err = checkText(b.body) || (TAGS.includes(b.tag) ? "" : "Pick a mood.");
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  const [{ n }] = await q("select count(*)::int n from letters where author=$1 and created_at>now()-interval '1 day'", [u.id]);
  if (n >= 3) return NextResponse.json({ error: "That's three letters today. Come back tomorrow." }, { status: 429 });
  if (b.gold === true) {
    const [uRow] = await q("update users set gold=gold-1 where id=$1 and gold>=1 returning gold", [u.id]);
    if (!uRow) return NextResponse.json({ error: "You have no Gold Stamps yet. Buy one in the Post Office." }, { status: 402 });
    const [{ id }] = await q("insert into letters(author,body,tag,gold,gold_until) values($1,$2,$3,true,now()+interval '3 days') returning id", [u.id, b.body.trim(), b.tag]);
    return NextResponse.json({ ok: 1, id });
  }
  const [{ id }] = await q("insert into letters(author,body,tag) values($1,$2,$3) returning id", [u.id, b.body.trim(), b.tag]);
  return NextResponse.json({ ok: 1, id });
}
