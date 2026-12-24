import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { me, needsVerify } from "@/lib/auth";
import { TAGS, checkText } from "@/lib/rules";
import { nextStreak, plausibleDayKey } from "@/lib/prompt";
import { cleanSafetyPrefs } from "@/lib/safety";
const words = (t) => new Set(t.toLowerCase().match(/[a-z]{5,}/g) || []);
export async function GET(req) {
  const u = await me();
  const tag = new URL(req.url).searchParams.get("tag");
  const useTag = TAGS.includes(tag);
  const skyQuery = (safety) => q(
    `select l.id,l.body,l.tag,(l.gold and coalesce(l.gold_until,'-infinity'::timestamptz)>now()) as gold,l.gold_until as "goldUntil",l.created_at as at,(l.author=$1) as mine,${safety ? 'coalesce(l.verified_only,false)' : "false"} as "verifiedOnly" from letters l
     where l.claimer is null and not l.removed and not coalesce(l.evergreen,false) and l.created_at>now()-interval '7 days'
     and (select count(*) from reports r where r.letter=l.id)<3
     ${safety ? `and not exists (select 1 from blocks bl where bl.blocker=$1 and bl.blocked=l.author)
     and not exists (select 1 from hides h where h.user_id=$1 and h.letter=l.id)` : ""}
     ${useTag ? "and l.tag=$2" : ""}
     order by (l.gold and coalesce(l.gold_until,'-infinity'::timestamptz)>now()) desc, l.created_at desc limit 80`, useTag ? [u?.id || 0, tag] : [u?.id || 0]);
  // Safety tables not migrated yet: sky still loads, just unfiltered.
  const rows = await skyQuery(true).catch(() => skyQuery(false));
  let tagN = {}, mine = new Set();
  if (u) {
    for (const r of await q("select body,tag from letters where author=$1 or claimer=$1 order by created_at desc limit 30", [u.id])) {
      tagN[r.tag] = (tagN[r.tag] || 0) + 1; words(r.body).forEach((w) => mine.add(w));
    }
  }
  const letters = rows.map((r) => {
    let score = (tagN[r.tag] || 0) * 2 + (u?.onboarding?.moods?.includes(r.tag) ? 3 : 0);
    words(r.body).forEach((w) => { if (mine.has(w)) score++; });
    return { ...r, score: r.mine ? 0 : score };
  });
  return NextResponse.json({ letters });
}
export async function POST(req) {
  const u = await me();
  if (!u) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  if (needsVerify(u)) return NextResponse.json({ error: "Please verify your email first. Check your inbox." }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const err = checkText(b.body) || (TAGS.includes(b.tag) ? "" : "Pick a mood.");
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  const [{ n }] = await q("select count(*)::int n from letters where author=$1 and created_at>now()-interval '1 day'", [u.id]);
  if (n >= 3) return NextResponse.json({ error: "That's three letters today. Come back tomorrow." }, { status: 429 });
  const promptDay = plausibleDayKey(b.promptDay);
  const verifiedOnly = cleanSafetyPrefs(u.safety).verifiedOnly;
  const insert = async (gold) => {
    // Prompt tag is best-effort: a database without the column yet still
    // takes the letter, just without the tag.
    const cols = gold ? "author,body,tag,gold,gold_until" : "author,body,tag";
    const vals = gold ? "$1,$2,$3,true,now()+interval '3 days'" : "$1,$2,$3";
    // Verified gate never falls back silently: if the column is missing
    // the letter is refused rather than sent unprotected.
    const extraCols = (promptDay ? ",prompt_day" : "") + (verifiedOnly ? ",verified_only" : "");
    const extraVals = (promptDay ? ",$4" : "") + (verifiedOnly ? ",true" : "");
    if (extraCols) {
      try { return await q(`insert into letters(${cols}${extraCols}) values(${vals}${extraVals}) returning id`,
        promptDay ? [u.id, b.body.trim(), b.tag, promptDay] : [u.id, b.body.trim(), b.tag]); }
      catch (e) { if (verifiedOnly) throw e; /* prompt tag only: fall through untagged */ }
    }
    return q(`insert into letters(${cols}) values(${vals}) returning id`, [u.id, b.body.trim(), b.tag]);
  };
  let id;
  try {
  if (b.gold === true) {
    const [uRow] = await q("update users set gold=gold-1 where id=$1 and gold>=1 returning gold", [u.id]);
    if (!uRow) return NextResponse.json({ error: "You have no Gold Stamps yet. Buy one in the Post Office." }, { status: 402 });
    [{ id }] = await insert(true);
  } else {
    [{ id }] = await insert(false);
  }
  } catch {
    return NextResponse.json({ error: "The verified-email setting isn't switched on yet, so this letter wasn't sent unprotected. Please try again later." }, { status: 500 });
  }
  // Streak folds in after the letter exists and can never fail the send.
  let streak = null;
  try {
    const key = plausibleDayKey(b.day) || new Date().toISOString().slice(0, 10);
    const folded = nextStreak(u.streak, key);
    streak = folded.streak;
    if (folded.counted) await q("update users set streak=$1 where id=$2", [JSON.stringify(streak), u.id]);
  } catch { /* streak column not migrated yet */ }
  return NextResponse.json({ ok: 1, id, streak });
}
