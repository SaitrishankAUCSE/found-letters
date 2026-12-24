import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { me, needsVerify } from "@/lib/auth";
import { checkText } from "@/lib/rules";
import { cleanReason, verifiedGate } from "@/lib/safety";
import { cleanReaction, countReactions } from "@/lib/reactions";
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });
const ok = () => NextResponse.json({ ok: 1 });
// Best-effort, like the Firebase path: a missing notifications table must
// never break catching, replying or keeping.
const notify = async (recipient, actor, type, letter) => {
  if (!recipient || recipient === actor) return;
  try {
    await q(`insert into notifications(recipient,actor,type,letter) values($1,$2,$3,$4)
      on conflict(recipient,letter,type) do update set actor=excluded.actor,created_at=now(),read_at=null`,
      [recipient, actor, type, letter]);
  } catch {}
};

const reactionsOf = async (letter, uid) => {
  const rows = await q("select user_id,type from reactions where letter=$1", [letter]);
  return { counts: countReactions(rows.map((r) => r.type)),
    mine: cleanReaction(rows.find((r) => r.user_id === uid)?.type) };
};
export async function GET(req, { params }) {
  const u = await me();
  if (!u) return bad("Please log in.", 401);
  if (params.action !== "reactions") return bad("Not found", 404);
  const id = Number(params.id);
  const [l] = id ? await q("select * from letters where id=$1 and not removed", [id]) : [];
  if (!l || (l.claimer && l.author !== u.id && l.claimer !== u.id)) return bad("That letter is gone.", 404);
  try { return NextResponse.json(await reactionsOf(id, u.id)); }
  catch { return bad("Reactions aren't switched on yet.", 500); }
}
export async function POST(req, { params }) {
  const u = await me();
  if (!u) return bad("Please log in.", 401);
  if ((params.action === "claim" || params.action === "message") && needsVerify(u)) return bad("Please verify your email first. Check your inbox.", 403);
  const id = Number(params.id), a = params.action;
  const b = await req.json().catch(() => ({}));
  const [l] = id ? await q("select * from letters where id=$1 and not removed", [id]) : [];
  if (!l) return bad("That letter is gone.", 404);
  const blockedEither = async (x, y) => {
    if (!x || !y) return false;
    try { const [r] = await q("select 1 from blocks where (blocker=$1 and blocked=$2) or (blocker=$2 and blocked=$1)", [x, y]); return !!r; }
    catch { return false; }
  };
  if (a === "report") {
    if (l.author === u.id) return bad("That's your own letter — take it down instead if you don't want it in the sky.");
    const reason = cleanReason(b.reason);
    let already = false;
    try {
      const r = await q("insert into reports(letter,reporter,reason) values($1,$2,$3) on conflict do nothing returning letter", [id, u.id, reason]);
      already = !r.length;
    } catch {
      const r = await q("insert into reports(letter,reporter) values($1,$2) on conflict do nothing returning letter", [id, u.id]);
      already = !r.length;
    }
    let hidden = true;
    try { await q("insert into hides(user_id,letter) values($1,$2) on conflict do nothing", [u.id, id]); }
    catch { hidden = false; }
    return NextResponse.json({ ok: 1, ...(already ? { already: true } : {}), ...(hidden ? {} : { hidden: false }) });
  }
  if (a === "react") {
    if (l.author === u.id) return bad("That's your own letter — reactions are for other people's letters.");
    const type = cleanReaction(b.type);
    if (!type) return bad("Pick a reaction.");
    if (l.claimer && l.claimer !== u.id) return bad("That letter is gone.", 404);
    if (await blockedEither(u.id, l.author))
      return bad("You blocked this writer, so this stays closed. Unblock in Settings → Safety if that was a mistake.", 403);
    if (!verifiedGate({ verifiedOnly: !!l.verified_only }, { verified: !!u.verified }))
      return bad("The writer only accepts replies from verified emails. Verify yours from Settings first.", 403);
    try {
      const [hidden] = await q("select 1 from hides where user_id=$1 and letter=$2", [u.id, id]).catch(() => [null]);
      const [reported] = await q("select 1 from reports where letter=$1 and reporter=$2", [id, u.id]).catch(() => [null]);
      const [{ n: reportN }] = await q("select count(*)::int n from reports where letter=$1", [id]).catch(() => [{ n: 0 }]);
      if (hidden || reported || reportN >= 3) return bad("That letter is gone.", 404);
      const [cur] = await q("select type from reactions where letter=$1 and user_id=$2", [id, u.id]);
      if (cur && cur.type === type) {
        await q("delete from reactions where letter=$1 and user_id=$2", [id, u.id]);
      } else {
        await q(`insert into reactions(letter,user_id,type) values($1,$2,$3)
          on conflict(letter,user_id) do update set type=excluded.type,created_at=now()`, [id, u.id, type]);
        await notify(l.author, u.id, "reaction", id);
      }
      return NextResponse.json({ ok: 1, ...(await reactionsOf(id, u.id)) });
    } catch { return bad("Reactions aren't switched on yet.", 500); }
  }
  if (a === "claim") {
    if (l.author === u.id) return bad("That's your own letter.");
    const e = checkText(b.body); if (e) return bad(e);
    if (await blockedEither(u.id, l.author)) return bad("This thread is closed.", 403);
    if (!verifiedGate({ verifiedOnly: !!l.verified_only }, { verified: !!u.verified }))
      return bad("The writer only accepts replies from verified emails. Verify yours from Settings, then catch this letter.", 403);
    const r = await q("update letters set claimer=$1 where id=$2 and claimer is null returning id", [u.id, id]);
    if (!r.length) return bad("Someone found this one first.", 409);
    await q("insert into messages(letter,sender,body) values($1,$2,$3)", [id, u.id, b.body.trim()]);
    await notify(l.author, u.id, "caught", id);
    return ok();
  }
  if (a === "remove") {
    if (l.author !== u.id || l.claimer) return bad("You can only take down unclaimed letters of your own.", 403);
    await q("update letters set removed=true where id=$1", [id]); return ok();
  }
  if (l.author !== u.id && l.claimer !== u.id) return bad("That's not your thread.", 403);
  if ((a === "message" || a === "keep") && await blockedEither(u.id, l.author === u.id ? l.claimer : l.author))
    return bad("This thread is closed. Unblock in Settings → Safety if that was a mistake.", 403);
  const ms = await q("select sender from messages where letter=$1 order by id", [id]);
  const kept = l.keep_author && l.keep_claimer, mineN = ms.filter((m) => m.sender === u.id).length;
  if (a === "message") {
    const e = checkText(b.body); if (e) return bad(e);
    const last = ms[ms.length - 1];
    if (!last || last.sender === u.id) return bad("Wait for their reply.");
    if (!kept && mineN >= 3) return bad("This thread is closed. Keep each other to carry on.");
    await q("insert into messages(letter,sender,body) values($1,$2,$3)", [id, u.id, b.body.trim()]);
    await notify(l.author === u.id ? l.claimer : l.author, u.id, "reply", id);
    return ok();
  }
  if (a === "keep") {
    if (!mineN || mineN === ms.length) return bad("Write back and forth first.");
    await q(`update letters set ${l.author === u.id ? "keep_author" : "keep_claimer"}=true where id=$1`, [id]);
    const otherKept = l.author === u.id ? l.keep_claimer : l.keep_author;
    await notify(l.author === u.id ? l.claimer : l.author, u.id, otherKept ? "kept" : "keep", id);
    return ok();
  }
  return bad("Not found", 404);
}
