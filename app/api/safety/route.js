import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { me } from "@/lib/auth";
import { cleanBlockLabel } from "@/lib/safety";
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

// Legacy mirror of the Firebase safety API. One blocks table by user id
// serves both letter and friend blocks here (no anonymous aid split).
export async function GET() {
  const u = await me();
  if (!u) return bad("Please log in.", 401);
  try {
    const [b, h] = await Promise.all([
      q("select blocked,label,created_at from blocks where blocker=$1 order by created_at desc", [u.id]),
      q("select letter from hides where user_id=$1", [u.id]),
    ]);
    const row = (r) => ({ id: String(r.blocked), label: cleanBlockLabel(r.label), at: new Date(r.created_at).getTime() });
    return NextResponse.json({ blocks: b.map(row), friendBlocks: [], hides: h.map((r) => String(r.letter)) });
  } catch { return bad("Safety settings aren't switched on yet.", 500); }
}

export async function POST(req) {
  const u = await me();
  if (!u) return bad("Please log in.", 401);
  const b = await req.json().catch(() => ({}));
  try {
    if (b.action === "hide" || b.action === "block-letter") {
      const id = Number(b.letterId);
      const [l] = id ? await q("select author,claimer from letters where id=$1 and not removed", [id]) : [];
      if (!l) return bad("That letter is gone.", 404);
      const other = l.author === u.id ? l.claimer : l.author;
      if (!other || other === u.id) return bad(b.action === "hide" ? "That's your own letter — it stays in your sky." : "There's no one else on this letter to block.");
      if (b.action === "hide") await q("insert into hides(user_id,letter) values($1,$2) on conflict do nothing", [u.id, id]);
      else await q("insert into blocks(blocker,blocked,label) values($1,$2,$3) on conflict do nothing", [u.id, other, cleanBlockLabel(b.label)]);
      return NextResponse.json({ ok: 1 });
    }
    if (b.action === "unhide") { await q("delete from hides where user_id=$1 and letter=$2", [u.id, Number(b.letterId)]); return NextResponse.json({ ok: 1 }); }
    if (b.action === "unhide-all") { await q("delete from hides where user_id=$1", [u.id]); return NextResponse.json({ ok: 1 }); }
    if (b.action === "unblock" || b.action === "unblock-friend") {
      await q("delete from blocks where blocker=$1 and blocked=$2", [u.id, Number(b.id)]);
      return NextResponse.json({ ok: 1 });
    }
    if (b.action === "block-friend") {
      const other = Number(b.id);
      if (!other || other === u.id) return bad("Pick someone else.");
      await q("insert into blocks(blocker,blocked,label) values($1,$2,$3) on conflict do nothing", [u.id, other, cleanBlockLabel(b.label)]);
      await q("delete from friendships where (requester=$1 and addressee=$2) or (requester=$2 and addressee=$1)", [u.id, other]);
      return NextResponse.json({ ok: 1 });
    }
  } catch { return bad("Safety settings aren't switched on yet. Please try again later.", 500); }
  return bad("Not found", 404);
}
