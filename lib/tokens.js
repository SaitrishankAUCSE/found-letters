import crypto from "crypto";
import { q } from "./db";
const h = (t) => crypto.createHash("sha256").update(t).digest("hex");
export async function makeToken(kind, userId, hours = 24) {
  const raw = crypto.randomBytes(24).toString("hex");
  await q("insert into tokens(hash,kind,user_id,expires) values($1,$2,$3,now()+($4||' hours')::interval)", [h(raw), kind, userId, String(hours)]);
  return raw;
}
export async function useToken(kind, raw) {
  const r = await q("delete from tokens where hash=$1 and kind=$2 and expires>now() returning user_id", [h(String(raw || "")), kind]);
  return r[0]?.user_id || null;
}
