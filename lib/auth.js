import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { q } from "./db";
const key = () => {
  if (process.env.NODE_ENV === "production" && !process.env.AUTH_SECRET) throw new Error("AUTH_SECRET is not set");
  return new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret-change-me");
};
export async function setSession(id) {
  const t = await new SignJWT({ id }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("30d").sign(key());
  cookies().set("fl", t, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 2592000 });
}
export const clearSession = () => cookies().delete("fl");
export async function me() {
  const t = cookies().get("fl")?.value;
  if (!t) return null;
  try {
    const { payload } = await jwtVerify(t, key());
    let u;
    try { [u] = await q("select id,email,pen,emoji,verified,onboarding,notify_prefs,streak,safety from users where id=$1", [payload.id]); }
    catch {
      try { [u] = await q("select id,email,pen,emoji,verified,onboarding,notify_prefs,streak from users where id=$1", [payload.id]); }
      catch { try { [u] = await q("select id,email,pen,emoji,verified,onboarding,notify_prefs from users where id=$1", [payload.id]); }
      catch { [u] = await q("select id,email,pen,emoji,verified,onboarding from users where id=$1", [payload.id]); } }
    }
    return u || null;
  } catch { return null; }
}
export const isAdmin = (u) => !!u && !!process.env.ADMIN_EMAIL && u.email === process.env.ADMIN_EMAIL.trim().toLowerCase();
// When email sending is configured, new accounts must verify before posting.
export const needsVerify = (u) => !!process.env.RESEND_API_KEY && !u.verified;
