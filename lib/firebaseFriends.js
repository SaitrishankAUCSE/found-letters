// Friend search, requests (max 1 sent per day) and friend list for the Firebase edition.
// Public names and icons live in `profiles/{uid}`. Requests live in `friendships/{requester}_{addressee}`.
import { doc, getDoc, getDocs, updateDoc, deleteDoc, writeBatch, collection, query, where, limit, serverTimestamp } from "firebase/firestore";
import { iBlockedUid, myBlockedUids } from "./firebaseSafety";
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });
const E = (m, s = 400) => J({ error: m }, s);
const today = () => new Date().toISOString().slice(0, 10);
const sameDay = (ms) => typeof ms === "number" && new Date(ms).toISOString().slice(0, 10) === today();
// lastFriendReqDay is a server timestamp now; older accounts stored an ISO date string.
const stampedToday = (v) => (v && typeof v.toMillis === "function" ? sameDay(v.toMillis()) : v === today());

export async function friendsFirebase(db, u, action, b, term) {
  if (!u) return E("Please log in.", 401);
  const me = u.uid, fr = collection(db, "friendships");
  if (!action) {
    const [out, inc, uSnap] = await Promise.all([
      getDocs(query(fr, where("requester", "==", me))),
      getDocs(query(fr, where("addressee", "==", me))),
      getDoc(doc(db, "users", me)),
    ]);
    const outDocs = out.docs.map((d) => d.data());
    const usedToday = stampedToday(uSnap.data()?.lastFriendReqDay) || outDocs.some((r) => sameDay(r.createdAt));
    const blocked = await myBlockedUids(db, me);
    const rows = [...outDocs, ...inc.docs.map((d) => d.data())]
      .map((r) => ({ ...r, other: r.requester === me ? r.addressee : r.requester }))
      .filter((r) => !blocked.has(r.other));
    const seen = new Map(); rows.forEach((r) => seen.set(r.other, r));
    const relOf = (id) => { const r = seen.get(id); return !r ? "none" : r.status === "accepted" ? "friend" : r.requester === me ? "outgoing" : "incoming"; };
    const profile = async (id) => { const s = await getDoc(doc(db, "profiles", id)); const d = s.data() || {}; return { id, pen: d.pen || "someone", emoji: d.emoji || "🙂" }; };
    const friends = await Promise.all([...seen.values()].filter((r) => r.status === "accepted").map((r) => profile(r.other)));
    const incoming = await Promise.all([...seen.values()].filter((r) => r.status === "pending" && r.addressee === me).map((r) => profile(r.other)));
    const outgoing = await Promise.all([...seen.values()].filter((r) => r.status === "pending" && r.requester === me).map((r) => profile(r.other)));
    let results = [];
    const t = (term || "").trim().toLowerCase().replace(/^@/, "").replace(/\s+/g, "");
    if (t.length >= 2) {
      const s = await getDocs(query(collection(db, "profiles"), where("penLower", ">=", t), where("penLower", "<=", t + "\uf8ff"), limit(11)));
      results = s.docs.slice(0, 10).filter((d) => !blocked.has(d.id))
        .map((d) => ({ id: d.id, pen: d.data().pen, emoji: d.data().emoji, rel: d.id === me ? "self" : relOf(d.id) }));
      // Exact-name fallback via pens/{penLower}: finds accounts whose profile doc
      // is missing penLower (legacy) and confirms an exact pen name exists.
      if (!results.some((r) => (r.pen || "").toLowerCase() === t)) {
        const penSnap = await getDoc(doc(db, "pens", t)).catch(() => null);
        const uid = penSnap?.exists() ? penSnap.data().uid : null;
        if (uid && !blocked.has(uid) && !results.some((r) => r.id === uid)) {
          const p = await profile(uid);
          results.unshift({ ...p, pen: p.pen === "someone" ? t : p.pen, rel: uid === me ? "self" : relOf(uid) });
        }
      }
    }
    return J({ friends, incoming, outgoing, results, canRequestToday: !usedToday });
  }
  const id = String(b.id || "");
  if (!id || id === me) return E("Pick someone else.");
  if (action === "request") {
    if (await iBlockedUid(db, me, id)) return E("You blocked this person. Unblock in Settings → Safety first if that was a mistake.", 403);
    const [a, c, uSnap, outSnap] = await Promise.all([
      getDoc(doc(fr, `${me}_${id}`)),
      getDoc(doc(fr, `${id}_${me}`)),
      getDoc(doc(db, "users", me)),
      getDocs(query(fr, where("requester", "==", me))),
    ]);
    if (a.exists() || c.exists()) return E("You're already connected or a request is pending.", 409);
    const usedToday = stampedToday(uSnap.data()?.lastFriendReqDay) || outSnap.docs.some((d) => sameDay(d.data().createdAt));
    if (usedToday) return E("You can send only one friend request per day. Try again tomorrow.", 429);
    try {
      const bt = writeBatch(db);
      bt.set(doc(fr, `${me}_${id}`), { requester: me, addressee: id, status: "pending", createdAt: Date.now() });
      bt.update(doc(db, "users", me), { lastFriendReqDay: serverTimestamp() });
      await bt.commit();
    } catch { return E("Couldn't send the request. They may not be accepting requests.", 403); }
    return J({ ok: 1 });
  }
  if (action === "accept") {
    if (await iBlockedUid(db, me, id)) return E("You blocked this person, so this request stays closed.", 403);
    try { await updateDoc(doc(fr, `${id}_${me}`), { status: "accepted" }); } catch { return E("That request is gone.", 404); }
    return J({ ok: 1 });
  }
  if (action === "decline") {
    try { await deleteDoc(doc(fr, `${id}_${me}`)); } catch {}
    return J({ ok: 1 });
  }
  if (action === "remove") {
    for (const fid of [`${me}_${id}`, `${id}_${me}`]) { const s = await getDoc(doc(fr, fid)); if (s.exists()) await deleteDoc(doc(fr, fid)).catch(() => {}); }
    return J({ ok: 1 });
  }
  return E("Not found", 404);
}
