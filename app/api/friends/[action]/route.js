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
  const blockedEither = async () => {
    try { const [r] = await q("select 1 from blocks where (blocker=$1 and blocked=$2) or (blocker=$2 and blocked=$1)", [u.id, other]); return !!r; }
    catch { return false; }
  };
  if (a === "request") {
    if (await blockedEither()) return bad("Couldn't send the request. They may not be accepting requests.", 403);
    const today = new Date().toISOString().slice(0, 10);
    const [ex] = await q("select 1 from friendships where (requester=$1 and addressee=$2) or (requester=$2 and addressee=$1)", [u.id, other]);
    if (ex) return bad("You're already connected or a request is pending.", 409);
    const [uRow] = await q("select last_friend_req_day as d from users where id=$1", [u.id]);
    const [sentToday] = await q("select 1 from friendships where requester=$1 and created_at >= date_trunc('day', now()) limit 1", [u.id]);
    if (uRow?.d === today || sentToday) return bad("You can send only one friend request per day. Try again tomorrow.", 429);
    await q("insert into friendships(requester,addressee,status) values($1,$2,'pending')", [u.id, other]);
    await q("update users set last_friend_req_day=$1 where id=$2", [today, u.id]);
  } else if (a === "accept") {
    if (await blockedEither()) return bad("This request is closed.", 403);
    await q("update friendships set status='accepted' where requester=$1 and addressee=$2 and status='pending'", [other, u.id]);
  } else if (a === "decline") {
    await q("delete from friendships where requester=$1 and addressee=$2 and status='pending'", [other, u.id]);
  } else if (a === "remove") {
    await q("delete from friendships where (requester=$1 and addressee=$2) or (requester=$2 and addressee=$1)", [u.id, other]);
  } else return bad("Not found", 404);
  return NextResponse.json({ ok: 1 });
}
