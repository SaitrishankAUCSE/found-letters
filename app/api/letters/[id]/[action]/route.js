import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { me, needsVerify } from "@/lib/auth";
import { checkText } from "@/lib/rules";
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });
const ok = () => NextResponse.json({ ok: 1 });
export async function POST(req, { params }) {
  const u = await me();
  if (!u) return bad("Please log in.", 401);
  if ((params.action === "claim" || params.action === "message") && needsVerify(u)) return bad("Please verify your email first. Check your inbox.", 403);
  const id = Number(params.id), a = params.action;
  const b = await req.json().catch(() => ({}));
  const [l] = id ? await q("select * from letters where id=$1 and not removed", [id]) : [];
  if (!l) return bad("That letter is gone.", 404);
  if (a === "report") { await q("insert into reports(letter,reporter) values($1,$2) on conflict do nothing", [id, u.id]); return ok(); }
  if (a === "claim") {
    if (l.author === u.id) return bad("That's your own letter.");
    const e = checkText(b.body); if (e) return bad(e);
    const r = await q("update letters set claimer=$1 where id=$2 and claimer is null returning id", [u.id, id]);
    if (!r.length) return bad("Someone found this one first.", 409);
    await q("insert into messages(letter,sender,body) values($1,$2,$3)", [id, u.id, b.body.trim()]);
    return ok();
  }
  if (a === "remove") {
    if (l.author !== u.id || l.claimer) return bad("You can only take down unclaimed letters of your own.", 403);
    await q("update letters set removed=true where id=$1", [id]); return ok();
  }
  if (l.author !== u.id && l.claimer !== u.id) return bad("That's not your thread.", 403);
  const ms = await q("select sender from messages where letter=$1 order by id", [id]);
  const kept = l.keep_author && l.keep_claimer, mineN = ms.filter((m) => m.sender === u.id).length;
  if (a === "message") {
    const e = checkText(b.body); if (e) return bad(e);
    const last = ms[ms.length - 1];
    if (!last || last.sender === u.id) return bad("Wait for their reply.");
    if (!kept && mineN >= 3) return bad("This thread is closed. Keep each other to carry on.");
    await q("insert into messages(letter,sender,body) values($1,$2,$3)", [id, u.id, b.body.trim()]);
    return ok();
  }
  if (a === "keep") {
    if (!mineN || mineN === ms.length) return bad("Write back and forth first.");
    await q(`update letters set ${l.author === u.id ? "keep_author" : "keep_claimer"}=true where id=$1`, [id]);
    return ok();
  }
  return bad("Not found", 404);
}
