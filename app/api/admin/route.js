import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { me, isAdmin } from "@/lib/auth";
const no = () => NextResponse.json({ error: "Forbidden" }, { status: 403 });
export async function GET() {
  if (!isAdmin(await me())) return no();
  const letters = await q(`select l.id,l.body,l.tag,l.removed,count(r.reporter)::int reports from letters l
    join reports r on r.letter=l.id group by l.id order by reports desc,l.created_at desc limit 100`);
  const [stats] = await q(`select (select count(*) from users)::int users,(select count(*) from letters where not removed)::int letters,(select count(*) from messages)::int messages`);
  return NextResponse.json({ letters, stats });
}
export async function POST(req) {
  if (!isAdmin(await me())) return no();
  const { id, action } = await req.json().catch(() => ({}));
  if (action === "remove") await q("update letters set removed=true where id=$1", [id]);
  else if (action === "dismiss") await q("delete from reports where letter=$1", [id]);
  else if (action === "restore") { await q("update letters set removed=false where id=$1", [id]); await q("delete from reports where letter=$1", [id]); }
  else return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  return NextResponse.json({ ok: 1 });
}
