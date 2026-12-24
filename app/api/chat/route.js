import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { me } from "@/lib/auth";
import { checkChatText } from "@/lib/rules";

const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });
const pair = (a, b) => (a < b ? [a, b] : [b, a]);

async function blockedEither(a, b) {
  try {
    const [r] = await q("select 1 from blocks where (blocker=$1 and blocked=$2) or (blocker=$2 and blocked=$1)", [a, b]);
    return !!r;
  } catch { return false; }
}
async function isFriend(a, b) {
  const [r] = await q(
    "select 1 from friendships where ((requester=$1 and addressee=$2) or (requester=$2 and addressee=$1)) and status='accepted'",
    [a, b]
  );
  return !!r;
}

export async function GET(req) {
  const u = await me();
  if (!u) return bad("Please log in.", 401);
  const withId = Number(new URL(req.url).searchParams.get("with") || 0);
  if (withId) {
    if (withId === u.id) return bad("Pick a friend to chat with.");
    if (await blockedEither(u.id, withId)) return bad("This chat is closed. Unblock in Settings → Safety if that was a mistake.", 403);
    if (!(await isFriend(u.id, withId))) return bad("Only accepted friends can chat.", 403);
    const [a, b] = pair(u.id, withId);
    const [partner] = await q("select id,pen,emoji from users where id=$1", [withId]);
    const rows = await q(
      "select id,sender,body,created_at as at from chat_messages where user_a=$1 and user_b=$2 order by created_at asc limit 200",
      [a, b]
    );
    return NextResponse.json({
      chatId: `${a}_${b}`,
      partner: partner || { id: withId, pen: "friend", emoji: "🙂" },
      messages: rows.map((r) => ({ id: r.id, mine: r.sender === u.id, body: r.body, at: new Date(r.at).getTime() })),
    });
  }
  const friends = await q(
    `select o.id,o.pen,o.emoji from friendships f
     join users o on o.id = case when f.requester=$1 then f.addressee else f.requester end
     where (f.requester=$1 or f.addressee=$1) and f.status='accepted'
     and not exists (select 1 from blocks bl where bl.blocker=$1 and bl.blocked=o.id)`,
    [u.id]
  );
  const threads = await Promise.all(friends.map(async (f) => {
    const [a, b] = pair(u.id, f.id);
    const [last] = await q(
      "select body,sender,created_at as at from chat_messages where user_a=$1 and user_b=$2 order by created_at desc limit 1",
      [a, b]
    );
    return {
      id: f.id,
      chatId: `${a}_${b}`,
      pen: f.pen,
      emoji: f.emoji,
      lastMessage: last?.body || "",
      lastAt: last ? new Date(last.at).getTime() : 0,
      lastMine: last ? last.sender === u.id : false,
    };
  }));
  threads.sort((x, y) => (y.lastAt || 0) - (x.lastAt || 0) || x.pen.localeCompare(y.pen));
  return NextResponse.json({ threads });
}

export async function POST(req) {
  const u = await me();
  if (!u) return bad("Please log in.", 401);
  const b = await req.json().catch(() => ({}));
  const other = Number(b.with);
  if (!other || other === u.id) return bad("Pick a friend to message.");
  const clean = String(b.body || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  const err = checkChatText(clean);
  if (err) return bad(err);
  if (await blockedEither(u.id, other)) return bad("This chat is closed. Unblock in Settings → Safety if that was a mistake.", 403);
  if (!(await isFriend(u.id, other))) return bad("Only accepted friends can chat.", 403);
  const [a, c] = pair(u.id, other);
  await q("insert into chat_messages(user_a,user_b,sender,body) values($1,$2,$3,$4)", [a, c, u.id, clean]);
  return NextResponse.json({ ok: 1, chatId: `${a}_${c}`, at: Date.now() });
}
