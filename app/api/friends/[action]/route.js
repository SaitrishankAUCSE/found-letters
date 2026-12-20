import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { me } from "@/lib/auth";
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });
export async function POST(req, { params }) {
  const u = await me();
  if (!u) return bad("Please log in.", 401);
  const b = await req.json().catch(() => ({}));
  const other = Number(b.id);
  if (!other || other === u.id) return bad("Pick someone else.");
  const a = params.action;
  if (a === "request") {
    const [ex] = await q("select 1 from friendships where (requester=$1 and addressee=$2) or (requester=$2 and addressee=$1)", [u.id, other]);
    if (ex) return bad("You're already connected or a request is pending.", 409);
    await q("insert into friendships(requester,addressee,status) values($1,$2,'pending')", [u.id, other]);
  } else if (a === "accept") {
    await q("update friendships set status='accepted' where requester=$1 and addressee=$2 and status='pending'", [other, u.id]);
  } else if (a === "decline") {
    await q("delete from friendships where requester=$1 and addressee=$2 and status='pending'", [other, u.id]);
  } else if (a === "remove") {
    await q("delete from friendships where (requester=$1 and addressee=$2) or (requester=$2 and addressee=$1)", [u.id, other]);
  } else return bad("Not found", 404);
  return NextResponse.json({ ok: 1 });
}
