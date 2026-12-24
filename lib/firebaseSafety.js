// Block / hide persistence for the Firebase edition.
// Letter blocks are keyed by anonymous aid; friend blocks by uid (friend
// chat already knows pen names). A block doc is readable only by the
// blocker, so the other person is never told — firestore.rules still sees
// it via exists() and enforces claim / message / keep / chat / requests.
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { blockId } from "./safety";

let cache = { aid: "", at: 0, blocked: new Set(), hides: new Set() };
export const clearSafetyCache = () => { cache = { aid: "", at: 0, blocked: new Set(), hides: new Set() }; };

// My blocked aids + hidden letter ids, cached briefly so the live sky
// subscription does not re-query on every snapshot. If the safety rules
// are not deployed yet the queries fail and the sky simply loads as before
// — safety filtering must never take the core loop down with it.
export async function safetySets(db, aid) {
  if (!aid) return { blocked: new Set(), hides: new Set() };
  if (cache.aid === aid && Date.now() - cache.at < 15000) return cache;
  try {
    const [b, h] = await Promise.all([
      getDocs(query(collection(db, "blocks"), where("blockerAid", "==", aid))),
      getDocs(query(collection(db, "hides"), where("aid", "==", aid))),
    ]);
    cache = {
      aid, at: Date.now(),
      blocked: new Set(b.docs.map((d) => d.data().blockedAid).filter(Boolean)),
      hides: new Set(h.docs.map((d) => String(d.data().letterId)).filter(Boolean)),
    };
  } catch (e) {
    console.warn("safety lists unavailable:", e?.code || e);
    cache = { aid, at: Date.now(), blocked: new Set(), hides: new Set() };
  }
  return cache;
}

// Did I block this aid? (The reverse direction is unreadable by design;
// rules enforce it and the UI words failures without naming anyone.)
export async function iBlockedAid(db, myAid, otherAid) {
  if (!myAid || !otherAid || myAid === otherAid) return false;
  const { blocked } = await safetySets(db, myAid);
  if (blocked.has(otherAid)) return true;
  try { return (await getDoc(doc(db, "blocks", blockId(myAid, otherAid)))).exists(); }
  catch { return false; }
}

// Friend blocks (uid-keyed). Same readability rule: only my own list.
export async function myBlockedUids(db, uid) {
  try {
    const s = await getDocs(query(collection(db, "userBlocks"), where("blocker", "==", uid)));
    return new Set(s.docs.map((d) => d.data().blocked).filter(Boolean));
  } catch { return new Set(); }
}
export async function iBlockedUid(db, uid, other) {
  if (!uid || !other || uid === other) return false;
  try { return (await getDoc(doc(db, "userBlocks", `${uid}_${other}`))).exists(); }
  catch { return false; }
}
