// One-time migration for the anonymous-author change. Run it ONCE, right after deploying the new firestore.rules.
// - gives every user who has written a letter a private random id (aid)
// - rewrites letters.author and letters.claimer from account uids to aids, and message senders too
// - moves reveal/{uid} docs to reveal/author and reveal/finder
// Safe to run again. Use --dry first to see what it would do.
// Run: GOOGLE_APPLICATION_CREDENTIALS=serviceAccount.json FIREBASE_PROJECT_ID=found-letters-2026 node scripts/migrate-aid.mjs --dry
import admin from "firebase-admin";
import crypto from "crypto";
admin.initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID });
const db = admin.firestore();
const DRY = process.argv.includes("--dry");
const isAid = (s) => typeof s === "string" && /^[a-f0-9]{32}$/.test(s);
const cache = new Map();

async function aidFor(uid) {
  if (cache.has(uid)) return cache.get(uid);
  const uref = db.collection("users").doc(uid), snap = await uref.get();
  let aid;
  if (snap.exists && isAid(snap.data().aid)) aid = snap.data().aid;
  else {
    aid = crypto.randomBytes(16).toString("hex");
    if (snap.exists) {
      console.log(`  new aid for user ${uid}`);
      if (!DRY) { await db.collection("aids").doc(aid).set({ uid }); await uref.update({ aid }); }
    } else console.log(`  user ${uid} no longer exists: letter becomes ownerless`);
  }
  cache.set(uid, aid);
  return aid;
}

const letters = await db.collection("letters").get();
let n = 0;
for (const doc of letters.docs) {
  const l = doc.data();
  if (isAid(l.author)) continue;
  n++;
  console.log(`letter ${doc.id}: author ${l.author}`);
  const aid = await aidFor(l.author);
  const claimerAid = l.claimer && !isAid(l.claimer) ? await aidFor(l.claimer) : l.claimer;
  const reveals = await doc.ref.collection("reveal").get();
  const msgs = await doc.ref.collection("messages").get();
  if (DRY) continue;
  const bt = db.batch();
  bt.update(doc.ref, { author: aid, claimer: claimerAid ?? null });
  for (const m of msgs.docs) {
    const s = m.data().sender;
    if (s === l.author) bt.update(m.ref, { sender: aid });
    else if (s === l.claimer) bt.update(m.ref, { sender: claimerAid });
  }
  for (const r of reveals.docs) {
    const role = r.id === l.author ? "author" : r.id === l.claimer ? "finder" : null;
    if (role) { bt.set(doc.ref.collection("reveal").doc(role), r.data()); bt.delete(r.ref); }
  }
  await bt.commit();
}
console.log(DRY ? `Dry run: ${n} letter(s) would change.` : `Migrated ${n} letter(s).`);
