// Stamps, Gold Stamps and Gold placement for the Firebase edition. Uses transactions so counts can't go negative.
import { doc, getDoc, runTransaction, serverTimestamp } from "firebase/firestore";
const AMOUNT = { guess: 5, match: 5, six: 4 };
const today = () => new Date().toISOString().slice(0, 10);
// Awards are stamped with server time (the rules require it). Older accounts stored an ISO date string instead.
const claimedToday = (v) => (v && typeof v.toMillis === "function" ? new Date(v.toMillis()).toISOString().slice(0, 10) === today() : v === today());
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });
const E = (m, s = 400) => J({ error: m }, s);
async function state(db, uid) {
  const d = (await getDoc(doc(db, "users", uid))).data() || {};
  const awards = {}; for (const [k, v] of Object.entries(d.awards || {})) awards[k] = v && typeof v.toMillis === "function" ? new Date(v.toMillis()).toISOString().slice(0, 10) : v;
  return { points: d.points || 0, gold: d.gold || 0, awards };
}
export async function postOfficeFirebase(db, u, action, b) {
  if (!u) return E("Please log in.", 401);
  if (!action) return J(await state(db, u.uid));
  const ref = doc(db, "users", u.uid);
  if (action === "award") {
    const amt = AMOUNT[b.game];
    if (!amt) return E("Unknown game.");
    try {
      await runTransaction(db, async (t) => {
        const d = (await t.get(ref)).data() || {};
        if (claimedToday((d.awards || {})[b.game])) throw new Error("claimed");
        t.update(ref, { points: (d.points || 0) + amt, [`awards.${b.game}`]: serverTimestamp() });
      });
    } catch { return E("You already earned this today. Come back tomorrow.", 409); }
    return J({ ok: 1 });
  }
  if (action === "buy-gold") {
    try {
      await runTransaction(db, async (t) => {
        const d = (await t.get(ref)).data() || {};
        if ((d.points || 0) < 100) throw new Error("short");
        t.update(ref, { points: d.points - 100, gold: (d.gold || 0) + 1 });
      });
    } catch { return E("You need 100 Stamps for a Gold Stamp."); }
    return J({ ok: 1 });
  }
  return E("Not found", 404);
}
export async function placeGoldFirebase(db, u, id) {
  if (!u) return E("Please log in.", 401);
  const uref = doc(db, "users", u.uid), lref = doc(db, "letters", id);
  try {
    await runTransaction(db, async (t) => {
      const l = (await t.get(lref)).data();
      const d = (await t.get(uref)).data() || {};
      if (!l || !d.aid || l.author !== d.aid || l.claimer || l.removed) throw new Error("own");
      if (l.gold && (l.goldUntil || 0) > Date.now()) throw new Error("already");
      if ((d.gold || 0) < 1) throw new Error("nogold");
      t.update(lref, { gold: true, goldUntil: Date.now() + 3 * 864e5 });
      t.update(uref, { gold: d.gold - 1 });
    });
  } catch (e) {
    const msg = e.message === "nogold" ? "You have no Gold Stamps yet." : e.message === "already" ? "This letter already has gold." : "You can only place gold on your own open letter.";
    return E(msg, 409);
  }
  return J({ ok: 1 });
}
