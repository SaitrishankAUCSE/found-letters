// Secure real-time direct chat for accepted friends (Firebase edition).
// Firestore rules enforce: only accepted friends can read/create a chat or append immutable messages.
import { doc, getDoc, getDocs, setDoc, writeBatch, collection, query, where, orderBy, limit, onSnapshot } from "firebase/firestore";
import { checkChatText } from "./rules";
import { iBlockedUid, myBlockedUids } from "./firebaseSafety";

const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });
const E = (m, s = 400) => J({ error: m }, s);
export const chatIdOf = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);

async function areFriends(db, me, other) {
  const [x, y] = await Promise.all([
    getDoc(doc(db, "friendships", `${me}_${other}`)),
    getDoc(doc(db, "friendships", `${other}_${me}`)),
  ]);
  return (x.exists() && x.data().status === "accepted") || (y.exists() && y.data().status === "accepted");
}

async function ensureChat(db, me, other) {
  const members = me < other ? [me, other] : [other, me];
  const cid = chatIdOf(me, other);
  const ref = doc(db, "chats", cid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, { members, createdAt: Date.now(), lastMessage: "", lastAt: 0, lastSender: "" });
  }
  return cid;
}

export async function chatFirebase(db, u, b, withId) {
  if (!u) return E("Please log in.", 401);
  const me = u.uid;

  // Send message
  if (b.__method === "POST") {
    const other = String(b.with || "").trim();
    if (!other || other === me) return E("Pick a friend to message.");
    const clean = String(b.body || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
    const err = checkChatText(clean);
    if (err) return E(err);
    if (await iBlockedUid(db, me, other)) return E("You blocked this person, so this chat is closed. Unblock in Settings → Safety if that was a mistake.", 403);
    if (!(await areFriends(db, me, other))) return E("Only accepted friends can chat.", 403);
    try {
      const cid = await ensureChat(db, me, other);
      const ts = Date.now();
      const bt = writeBatch(db);
      bt.set(doc(collection(db, "chats", cid, "messages")), { sender: me, body: clean, createdAt: ts });
      bt.update(doc(db, "chats", cid), { lastMessage: clean, lastAt: ts, lastSender: me });
      await bt.commit();
      return J({ ok: 1, chatId: cid, at: ts });
    } catch {
      return E("Couldn't send message. Please check you are still friends.", 403);
    }
  }

  // Load a specific friend's thread
  if (withId) {
    const other = String(withId).trim();
    if (!other || other === me) return E("Pick a friend to chat with.");
    if (await iBlockedUid(db, me, other)) return E("You blocked this person, so this chat is closed. Unblock in Settings → Safety if that was a mistake.", 403);
    if (!(await areFriends(db, me, other))) return E("Only accepted friends can chat.", 403);
    const cid = await ensureChat(db, me, other);
    const [pSnap, mSnap] = await Promise.all([
      getDoc(doc(db, "profiles", other)),
      getDocs(query(collection(db, "chats", cid, "messages"), orderBy("createdAt", "asc"), limit(200))),
    ]);
    const pr = pSnap.data() || {};
    const messages = mSnap.docs.map((d) => {
      const x = d.data();
      return { id: d.id, mine: x.sender === me, body: x.body, at: x.createdAt };
    });
    return J({ chatId: cid, partner: { id: other, pen: pr.pen || "friend", emoji: pr.emoji || "🙂" }, messages });
  }

  // List accepted friends with last chat preview
  const fr = collection(db, "friendships");
  const [out, inc] = await Promise.all([
    getDocs(query(fr, where("requester", "==", me), where("status", "==", "accepted"))),
    getDocs(query(fr, where("addressee", "==", me), where("status", "==", "accepted"))),
  ]);
  const blocked = await myBlockedUids(db, me);
  const ids = [...new Set([
    ...out.docs.map((d) => d.data().addressee),
    ...inc.docs.map((d) => d.data().requester),
  ])].filter((id) => !blocked.has(id));
  const threads = await Promise.all(ids.map(async (id) => {
    const cid = chatIdOf(me, id);
    const [pSnap, cSnap] = await Promise.all([
      getDoc(doc(db, "profiles", id)),
      getDoc(doc(db, "chats", cid)).catch(() => null),
    ]);
    const pr = pSnap.data() || {};
    const cd = cSnap?.exists() ? cSnap.data() : {};
    return {
      id,
      chatId: cid,
      pen: pr.pen || "friend",
      emoji: pr.emoji || "🙂",
      lastMessage: cd.lastMessage || "",
      lastAt: cd.lastAt || 0,
      lastMine: cd.lastSender === me,
    };
  }));
  threads.sort((a, c) => (c.lastAt || 0) - (a.lastAt || 0) || a.pen.localeCompare(c.pen));
  return J({ threads });
}

export function subscribeChatFirebase(db, auth, other, onData) {
  const me = auth.currentUser?.uid;
  if (!me || !other) return () => {};
  const cid = chatIdOf(me, other);
  const qMsgs = query(collection(db, "chats", cid, "messages"), orderBy("createdAt", "asc"), limit(200));
  return onSnapshot(qMsgs, (snap) => {
    onData(snap.docs.map((d) => {
      const x = d.data();
      return { id: d.id, mine: x.sender === me, body: x.body, at: x.createdAt };
    }));
  }, (err) => console.error(err));
}
