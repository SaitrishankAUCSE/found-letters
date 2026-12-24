import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { me } from "@/lib/auth";
import { cleanReaction, countReactions } from "@/lib/reactions";
export async function GET() {
  const u = await me();
  if (!u) return NextResponse.json({ letters: [] }, { status: 401 });
  const mineQuery = (safety) => q(`select l.*,ua.pen apen,ua.emoji aemoji,ua.onboarding aonb,uc.pen cpen,uc.emoji cemoji,uc.onboarding conb from letters l
    join users ua on ua.id=l.author left join users uc on uc.id=l.claimer
    where (l.author=$1 or l.claimer=$1) and not l.removed
    ${safety ? "and not exists (select 1 from blocks bl where bl.blocker=$1 and bl.blocked = case when l.author=$1 then l.claimer else l.author end)" : ""}
    order by l.created_at desc`, [u.id]);
  const ls = await mineQuery(true).catch(() => mineQuery(false));
  const ms = ls.length ? await q("select letter,sender,body from messages where letter=any($1) order by id", [ls.map((l) => l.id)]) : [];
  const rx = ls.length ? await q("select letter,user_id,type from reactions where letter=any($1)", [ls.map((l) => l.id)]).catch(() => null) : [];
  const letters = ls.map((l) => {
    const m = ms.filter((x) => x.letter === l.id), isA = l.author === u.id, kept = l.keep_author && l.keep_claimer;
    const myN = m.filter((x) => x.sender === u.id).length, last = m[m.length - 1];
    return {
      id: l.id, body: l.body, tag: l.tag, at: l.created_at ? new Date(l.created_at).getTime() : null,
      promptDay: l.prompt_day || null, gold: !!l.gold && !!l.gold_until && new Date(l.gold_until).getTime() > Date.now(),
      role: isA ? "author" : "finder",
      status: l.claimer ? (kept ? "kept" : "found") : "open",
      msgs: m.map((x) => ({ mine: x.sender === u.id, body: x.body })),
      canReply: !!last && last.sender !== u.id && (kept || myN < 3),
      reactions: rx === null ? null : { counts: countReactions(rx.filter((r) => r.letter === l.id).map((r) => r.type)),
        mine: cleanReaction(rx.find((r) => r.letter === l.id && r.user_id === u.id)?.type) },
      canKeep: !kept && myN > 0 && myN < m.length,
      keepMine: isA ? l.keep_author : l.keep_claimer, canBlock: !!l.claimer,
      partner: kept ? (() => { const o = isA ? l.conb : l.aonb; return { pen: isA ? l.cpen : l.apen, emoji: isA ? l.cemoji : l.aemoji, interests: o?.interests || [], style: o?.style || "", line: o?.line || "" }; })() : null,
    };
  });
  return NextResponse.json({ letters });
}
