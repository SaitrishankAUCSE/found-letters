import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { q } from "@/lib/db";
import { setSession, clearSession, me } from "@/lib/auth";
import { BAD, EMOJI } from "@/lib/rules";
import { cleanOnboarding } from "@/lib/onboarding";
import { cleanNotifyPrefs } from "@/lib/notifications";
import { cleanSafetyPrefs } from "@/lib/safety";
import { makeToken, useToken } from "@/lib/tokens";
import { sendMail, appUrl } from "@/lib/mail";
const tries = new Map();
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });
const ok = () => NextResponse.json({ ok: 1 });
const limited = (k) => { const n = tries.get(k) || 0; if (n > 8) return true; tries.set(k, n + 1); setTimeout(() => tries.delete(k), 6e5); return false; };
const sendVerify = async (u) => sendMail(u.email, "Verify your email", `Welcome to Found Letters. Confirm your email: ${appUrl()}/verify?token=${await makeToken("verify", u.id, 48)}`);
export async function POST(req, { params }) {
  const { action } = params;
  if (action === "logout") { clearSession(); return ok(); }
  const b = await req.json().catch(() => ({}));
  if (action === "profile") {
    const u = await me(); if (!u) return bad("Please log in.", 401);
    if (!EMOJI.includes(b.emoji)) return bad("Pick an icon.");
    await q("update users set emoji=$1 where id=$2", [b.emoji, u.id]); return ok();
  }
  if (action === "onboarding") {
    const u = await me(); if (!u) return bad("Please log in.", 401);
    let next;
    if (b.dismiss === true) {
      if (u.onboarding?.done) return ok();
      next = { ...(u.onboarding || {}), done: false, dismissedAt: Date.now() };
    } else {
      const { value, error } = cleanOnboarding(b);
      if (error) return bad(error);
      next = { ...value, done: true, at: Date.now() };
    }
    await q("update users set onboarding=$1 where id=$2", [JSON.stringify(next), u.id]);
    return NextResponse.json({ ok: 1, onboarding: next });
  }
  if (action === "notify-prefs") {
    const u = await me(); if (!u) return bad("Please log in.", 401);
    const next = cleanNotifyPrefs(b);
    try { await q("update users set notify_prefs=$1 where id=$2", [JSON.stringify(next), u.id]); }
    catch { return bad("Notification settings aren't switched on yet. Please try again later.", 500); }
    return NextResponse.json({ ok: 1, notifyPrefs: next });
  }
  if (action === "safety-prefs") {
    const u = await me(); if (!u) return bad("Please log in.", 401);
    const next = cleanSafetyPrefs(b);
    try { await q("update users set safety=$1 where id=$2", [JSON.stringify(next), u.id]); }
    catch { return bad("Safety settings aren't switched on yet. Please try again later.", 500); }
    return NextResponse.json({ ok: 1, safety: next });
  }
  if (action === "verify") {
    const id = await useToken("verify", b.token); if (!id) return bad("That link has expired.");
    await q("update users set verified=true where id=$1", [id]); return ok();
  }
  if (action === "reset") {
    if (String(b.password || "").length < 8) return bad("Password needs at least 8 characters.");
    const id = await useToken("reset", b.token); if (!id) return bad("That link has expired.");
    await q("update users set pass=$1 where id=$2", [await bcrypt.hash(String(b.password), 10), id]); return ok();
  }
  if (action === "resend" || action === "delete") {
    const u = await me(); if (!u) return bad("Please log in.", 401);
    if (action === "resend") { if (!u.verified) await sendVerify(u); return ok(); }
    await q("delete from users where id=$1", [u.id]); clearSession(); return ok();
  }
  const email = String(b.email || "").trim().toLowerCase(), pass = String(b.password || "");
  if (limited(action + email)) return bad("Too many tries. Wait a few minutes.", 429);
  if (!/^\S+@\S+\.\S+$/.test(email)) return bad("Enter a valid email.");
  if (action === "forgot") {
    const [u] = await q("select id,email from users where email=$1", [email]);
    if (u) await sendMail(u.email, "Reset your password", `Reset link (valid for 1 hour): ${appUrl()}/reset?token=${await makeToken("reset", u.id, 1)}`);
    return ok();
  }
  if (action === "signup") {
    const pen = String(b.pen || "").trim();
    if (!/^[A-Za-z0-9_]{3,16}$/.test(pen)) return bad("Pen name: 3 to 16 letters, numbers or underscores.");
    if (BAD.some((w) => pen.toLowerCase().includes(w))) return bad("Please pick a friendlier name.");
    if (pass.length < 8) return bad("Password needs at least 8 characters.");
    try {
      const [u] = await q("insert into users(email,pass,pen,emoji) values($1,$2,$3,$4) returning id",
        [email, await bcrypt.hash(pass, 10), pen, EMOJI.includes(b.emoji) ? b.emoji : EMOJI[0]]);
      await setSession(u.id); await sendVerify({ id: u.id, email });
      return ok();
    } catch (e) { return e.code === "23505" ? bad("That email or pen name is taken.", 409) : bad("Couldn't sign up.", 500); }
  }
  if (action === "login") {
    const [u] = await q("select id,pass from users where email=$1", [email]);
    if (!u || !(await bcrypt.compare(pass, u.pass))) return bad("Wrong email or password.", 401);
    tries.delete(action + email); await setSession(u.id); return ok();
  }
  return bad("Not found", 404);
}
