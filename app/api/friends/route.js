import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { me } from "@/lib/auth";
export async function GET(req) {
  const u = await me();
  if (!u) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  const term = (new URL(req.url).searchParams.get("q") || "").trim();
  const rows = await q(
    `select f.requester,f.addressee,f.status,o.id,o.pen,o.emoji from friendships f
     join users o on o.id = case when f.requester=$1 then f.addressee else f.requester end
     where (f.requester=$1 or f.addressee=$1)
     and not exists (select 1 from blocks bl where bl.blocker=$1 and bl.blocked=o.id)`, [u.id]);
  const card = (r) => ({ id: r.id, pen: r.pen, emoji: r.emoji });
  const rel = new Map(rows.map((r) => [r.id, r.status === "accepted" ? "friend" : r.requester === u.id ? "outgoing" : "incoming"]));
  let results = [];
  if (term.length >= 2) {
    const found = await q(`select id,pen,emoji from users where lower(pen) like lower($1) and id<>$2
      and not exists (select 1 from blocks bl where bl.blocker=$2 and bl.blocked=users.id) order by pen limit 10`,
      [term.replace(/[%_]/g, "\\$&") + "%", u.id]);
    results = found.map((x) => ({ ...card(x), rel: rel.get(x.id) || "none" }));
  }
  const today = new Date().toISOString().slice(0, 10);
  const [uRow] = await q("select last_friend_req_day as d from users where id=$1", [u.id]);
  const [sentToday] = await q("select 1 from friendships where requester=$1 and created_at >= date_trunc('day', now()) limit 1", [u.id]);
  const canRequestToday = !(uRow?.d === today || !!sentToday);
  return NextResponse.json({
    friends: rows.filter((r) => r.status === "accepted").map(card),
    incoming: rows.filter((r) => r.status === "pending" && r.addressee === u.id).map(card),
    outgoing: rows.filter((r) => r.status === "pending" && r.requester === u.id).map(card),
    results,
    canRequestToday,
  });
}
