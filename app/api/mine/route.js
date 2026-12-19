import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { me } from "@/lib/auth";
export async function GET() {
  const u = await me();
  if (!u) return NextResponse.json({ letters: [] }, { status: 401 });
  const ls = await q(`select l.*,ua.pen apen,ua.emoji aemoji,uc.pen cpen,uc.emoji cemoji from letters l
    join users ua on ua.id=l.author left join users uc on uc.id=l.claimer
    where (l.author=$1 or l.claimer=$1) and not l.removed order by l.created_at desc`, [u.id]);
  const ms = ls.length ? await q("select letter,sender,body from messages where letter=any($1) order by id", [ls.map((l) => l.id)]) : [];
  const letters = ls.map((l) => {
    const m = ms.filter((x) => x.letter === l.id), isA = l.author === u.id, kept = l.keep_author && l.keep_claimer;
    const myN = m.filter((x) => x.sender === u.id).length, last = m[m.length - 1];
    return {
      id: l.id, body: l.body, tag: l.tag, role: isA ? "author" : "finder",
      status: l.claimer ? (kept ? "kept" : "found") : "open",
      msgs: m.map((x) => ({ mine: x.sender === u.id, body: x.body })),
      canReply: !!last && last.sender !== u.id && (kept || myN < 3),
      canKeep: !kept && myN > 0 && myN < m.length,
      keepMine: isA ? l.keep_author : l.keep_claimer,
      partner: kept ? (isA ? { pen: l.cpen, emoji: l.cemoji } : { pen: l.apen, emoji: l.aemoji }) : null,
    };
  });
  return NextResponse.json({ letters });
}
