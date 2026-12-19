// Firebase backend for Found Letters.
// The UI calls fetch("/api/..."). This module answers those calls with Firebase Auth + Firestore
// straight from the browser. Real security comes from firestore.rules, not from this file.
import { initializeApp, getApps } from "firebase/app";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendEmailVerification, sendPasswordResetEmail, confirmPasswordReset, applyActionCode, deleteUser, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { getFirestore, collection, collectionGroup, doc, getDoc, getDocs, addDoc, setDoc, updateDoc, writeBatch, query, where, orderBy, limit, increment, getCountFromServer } from "firebase/firestore";
import { checkText, BAD, TAGS, EMOJI } from "./rules";

const cfg = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY, authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
const app = getApps()[0] || initializeApp(cfg), auth = getAuth(app), db = getFirestore(app);
const ready = new Promise((res) => { const off = onAuthStateChanged(auth, () => { off(); res(); }); });
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });
const E = (m, s = 400) => J({ error: m }, s);
const words = (t) => new Set(t.toLowerCase().match(/[a-z]{5,}/g) || []);
const WEEK = 7 * 864e5;
const profile = async (u) => { const s = await getDoc(doc(db, "users", u.uid)); return s.exists() ? s.data() : null; };
const isAdmin = async (u) => { try { return (await getDoc(doc(db, "admins", u.uid))).exists(); } catch { return false; } };
const lref = (id) => doc(db, "letters", id);
const msgsOf = async (id) => (await getDocs(query(collection(db, "letters", id, "messages"), orderBy("createdAt")))).docs.map((d) => d.data());

async function handle(url, b) {
  await ready;
  const [path, qs] = url.split("?"), p = path.replace(/^\/api\//, "").split("/"), u = auth.currentUser, post = b.__method === "POST";
  if (p[0] === "me") {
    if (!u) return J({ user: null });
    const pr = await profile(u).catch(() => null);
    return pr ? J({
      user: {
        pen: pr.pen,
        emoji: pr.emoji,
        verified: u.emailVerified,
        admin: await isAdmin(u),
        onboarded: !!pr.onboarded,
        age: pr.age || null,
        gender: pr.gender || "",
        moods: pr.moods || [],
        vibe: pr.vibe || "",
        writeTime: pr.writeTime || "",
        stamps: pr.stamps || 0,
        goldStamps: pr.goldStamps || 0,
        extraLetters: pr.extraLetters || 0,
        gameState: pr.gameState || {},
      },
    }) : J({ user: null });
  }
  if (p[0] === "auth") {
    const a = p[1];
    if (a === "onboard") {
      if (!u) return E("Please log in.", 401);
      const pr = await profile(u);
      if (!pr) return E("Profile not found.", 404);
      const pen = String(b.pen || pr.pen).trim();
      if (!/^[A-Za-z0-9_]{3,16}$/.test(pen)) return E("Pen name: 3 to 16 letters, numbers or underscores.");
      if (BAD.some((w) => pen.toLowerCase().includes(w))) return E("Please pick a friendlier name.");
      const age = Number(b.age);
      if (!Number.isInteger(age) || age < 18) return E("You must be 18 or older to use Found Letters.");
      if (age > 120) return E("Please enter a valid age.");
      const emoji = EMOJI.includes(b.emoji) ? b.emoji : pr.emoji || EMOJI[0];
      const moods = Array.isArray(b.moods) ? b.moods.filter((m) => TAGS.includes(m)) : [];
      if (!moods.length) return E("Pick at least one mood you enjoy reading.");
      const gender = String(b.gender || "Prefer not to say").slice(0, 32);
      const vibe = String(b.vibe || "").trim().slice(0, 120);
      if (vibe && /https?:|www\.|\.com\b|@\w+\.|\d{7,}/i.test(vibe)) return E("No links, emails or phone numbers in your note, please.");
      const writeTime = String(b.writeTime || "Whenever it hits").slice(0, 32);
      const lower = pen.toLowerCase();
      try {
        const bt = writeBatch(db);
        if (lower !== pr.penLower) {
          bt.set(doc(db, "pens", lower), { uid: u.uid });
          bt.delete(doc(db, "pens", pr.penLower));
        }
        bt.update(doc(db, "users", u.uid), { pen, penLower: lower, emoji, age, gender, moods, vibe, writeTime, onboarded: true });
        await bt.commit();
        return J({ ok: 1 });
      } catch {
        return E("That username is already taken. Try another one.", 409);
      }
    }
    if (a === "logout") { await signOut(auth); return J({ ok: 1 }); }
    if (a === "google") {
      let cred;
      try { cred = await signInWithPopup(auth, new GoogleAuthProvider()); }
      catch (e) {
        if (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request") return E("Sign-in cancelled.");
        if (e.code === "auth/account-exists-with-different-credential") return E("This email already has a password account. Log in with email & password to use it.", 409);
        if (e.code === "auth/user-disabled") return E("This account has been disabled.", 403);
        return E("Couldn't sign in with Google. Make sure Google sign-in is enabled in Firebase Console.", 500);
      }
      const existing = await profile(cred.user).catch(() => null);
      if (!existing) {
        const raw = (cred.user.displayName || cred.user.email?.split("@")[0] || "writer")
          .replace(/[^A-Za-z0-9_]/g, "").slice(0, 12);
        const base = raw.length >= 3 ? raw : "writer";
        let created = false;
        for (let i = 0; i < 6 && !created; i++) {
          const pen = i === 0 ? base : `${base.slice(0, 12)}_${Math.floor(100 + Math.random() * 900)}`;
          const lower = pen.toLowerCase();
          try {
            const bt = writeBatch(db);
            bt.set(doc(db, "pens", lower), { uid: cred.user.uid });
            bt.set(doc(db, "users", cred.user.uid), { pen, penLower: lower, emoji: EMOJI[0], createdAt: Date.now(), onboarded: false });
            await bt.commit();
            created = true;
          } catch {}
        }
        if (!created) return E("Couldn't finish creating your pen name. Please try again.", 500);
        return J({ ok: 1, needsOnboarding: true });
      }
      return J({ ok: 1, needsOnboarding: !existing.onboarded });
    }
    if (a === "reset") { try { await confirmPasswordReset(auth, b.token, b.password); return J({ ok: 1 }); } catch { return E("That link has expired."); } }
    if (a === "verify") { try { await applyActionCode(auth, b.token); await auth.currentUser?.reload(); return J({ ok: 1 }); } catch { return E("That link has expired."); } }
    if (a === "resend") { if (!u) return E("Please log in.", 401); await sendEmailVerification(u).catch(() => {}); return J({ ok: 1 }); }
    if (a === "delete") {
      if (!u) return E("Please log in.", 401);
      try {
        const mine = await getDocs(query(collection(db, "letters"), where("author", "==", u.uid))), bt = writeBatch(db);
        mine.docs.forEach((d) => bt.update(d.ref, { removed: true }));
        const pr = await profile(u); if (pr) bt.delete(doc(db, "pens", pr.penLower));
        bt.delete(doc(db, "users", u.uid)); await bt.commit(); await deleteUser(u); return J({ ok: 1 });
      } catch { return E("For safety, please log out, log in again, then delete your account."); }
    }
    const email = String(b.email || "").trim().toLowerCase(), pass = String(b.password || "");
    if (!/^\S+@\S+\.\S+$/.test(email)) return E("Enter a valid email.");
    if (a === "forgot") { await sendPasswordResetEmail(auth, email).catch(() => {}); return J({ ok: 1 }); }
    if (a === "login") {
      try { await signInWithEmailAndPassword(auth, email, pass); return J({ ok: 1 }); }
      catch (e) {
        if (e.code === "auth/user-disabled") return E("This account has been disabled.", 403);
        if (e.code === "auth/too-many-requests") return E("Too many attempts. Please wait a few minutes and try again.", 429);
        return E("Wrong email or password. If you signed up with Google, use Continue with Google.", 401);
      }
    }
    if (a === "signup") {
      const pen = String(b.pen || "").trim();
      if (!/^[A-Za-z0-9_]{3,16}$/.test(pen)) return E("Pen name: 3 to 16 letters, numbers or underscores.");
      if (BAD.some((w) => pen.toLowerCase().includes(w))) return E("Please pick a friendlier name.");
      if (pass.length < 8) return E("Password needs at least 8 characters.");
      let cred;
      try { cred = await createUserWithEmailAndPassword(auth, email, pass); }
      catch (e) {
        if (e.code === "auth/email-already-in-use") return E("An account with this email already exists. Log in with your password or Continue with Google.", 409);
        if (e.code === "auth/weak-password") return E("Password is too weak. Use at least 8 characters.");
        return E("Couldn't sign up.", 500);
      }
      try {
        const lower = pen.toLowerCase(), bt = writeBatch(db);
        bt.set(doc(db, "pens", lower), { uid: cred.user.uid });
        bt.set(doc(db, "users", cred.user.uid), { pen, penLower: lower, emoji: EMOJI.includes(b.emoji) ? b.emoji : EMOJI[0], createdAt: Date.now(), onboarded: false });
        await bt.commit();
      } catch { await deleteUser(cred.user).catch(() => {}); return E("That pen name is taken.", 409); }
      sendEmailVerification(cred.user).catch(() => {});
      return J({ ok: 1, needsOnboarding: true });
    }
  }
  if (p[0] === "post-office" && post) {
    if (!u) return E("Please log in to earn and spend Stamps.", 401);
    const pr = await profile(u);
    if (!pr) return E("Profile not found.", 404);
    const todayKey = new Date().toISOString().slice(0, 10);
    const gs = { ...(pr.gameState || {}) };
    const dayObj = { ...(gs[todayKey] || {}) };
    if (p[1] === "award") {
      const game = String(b.game || "");
      const maxByGame = { sixword: 4, mood: 8, unscramble: 3, prompt: 3, chain: 3, finish: 4, constellation: 4, memory: 3, toss: 3 };
      if (!maxByGame[game]) return E("Unknown activity.");
      if (dayObj[game]) return E("You already earned today's Stamps for this activity.");
      const amt = Math.min(Math.max(1, Number(b.stamps) || 0), maxByGame[game]);
      dayObj[game] = b.meta || true;
      gs[todayKey] = dayObj;
      const nextStamps = (pr.stamps || 0) + amt;
      await updateDoc(doc(db, "users", u.uid), { stamps: nextStamps, gameState: gs });
      return J({ ok: 1, stamps: nextStamps, added: amt, gameState: gs });
    }
    if (p[1] === "spend") {
      const cur = pr.stamps || 0;
      if (b.item === "extra_letter") {
        const cost = 5;
        if (cur < cost) return E(`You need ${cost} Stamps for an extra letter.`);
        const nextStamps = cur - cost;
        const nextExtra = (pr.extraLetters || 0) + 1;
        await updateDoc(doc(db, "users", u.uid), { stamps: nextStamps, extraLetters: nextExtra });
        return J({ ok: 1, stamps: nextStamps, extraLetters: nextExtra });
      }
      if (b.item === "gold_stamp") {
        const cost = 100;
        if (cur < cost) return E(`You need ${cost} Stamps to exchange for a Gold Stamp.`);
        const nextStamps = cur - cost;
        const nextGold = (pr.goldStamps || 0) + 1;
        await updateDoc(doc(db, "users", u.uid), { stamps: nextStamps, goldStamps: nextGold });
        return J({ ok: 1, stamps: nextStamps, goldStamps: nextGold });
      }
      return E("Unknown reward.");
    }
  }
  if (p[0] === "letters" && p.length === 1) {
    if (post) {
      if (!u) return E("Please log in.", 401);
      const e = checkText(b.body) || (TAGS.includes(b.tag) ? "" : "Pick a mood."); if (e) return E(e);
      const pr = await profile(u);
      const limitToday = 3 + ((pr && pr.extraLetters) || 0);
      const today = await getDocs(query(collection(db, "letters"), where("author", "==", u.uid), where("createdAt", ">", Date.now() - 864e5)));
      if (today.size >= limitToday) return E("That's your daily limit of letters. Visit Post Office to unlock one more with Stamps, or come back tomorrow.", 429);
      const useGold = !!b.gold;
      if (useGold && (pr?.goldStamps || 0) < 1) return E("You don't have a Gold Stamp yet. Exchange 100 Stamps in the Post Office.");
      try {
        await addDoc(collection(db, "letters"), { author: u.uid, body: b.body.trim(), tag: b.tag, createdAt: Date.now(), claimer: null, keepA: false, keepC: false, removed: false, evergreen: false, reportCount: 0, gold: useGold });
        if (useGold) await updateDoc(doc(db, "users", u.uid), { goldStamps: (pr.goldStamps || 1) - 1 });
        return J({ ok: 1 });
      } catch { return E("Couldn't send your letter. Please try again."); }
    }
    const tag = new URLSearchParams(qs || "").get("tag"), tagN = {}, mine = new Set();
    let snap;
    try { snap = await getDocs(query(collection(db, "letters"), where("claimer", "==", null), where("removed", "==", false), orderBy("createdAt", "desc"), limit(120))); }
    catch (err) { console.error(err); return J({ letters: [] }); }
    if (u) {
      const pr = await profile(u).catch(() => null);
      if (pr) {
        (pr.moods || []).forEach((m) => { tagN[m] = (tagN[m] || 0) + 2; });
        if (pr.vibe) words(pr.vibe).forEach((w) => mine.add(w));
      }
      const [x, y] = await Promise.all([getDocs(query(collection(db, "letters"), where("author", "==", u.uid))), getDocs(query(collection(db, "letters"), where("claimer", "==", u.uid)))]);
      [...x.docs, ...y.docs].forEach((d) => { const l = d.data(); tagN[l.tag] = (tagN[l.tag] || 0) + 1; words(l.body).forEach((w) => mine.add(w)); });
    }
    const letters = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      .filter((l) => (l.evergreen || Date.now() - l.createdAt < WEEK) && (l.reportCount || 0) < 3 && (!TAGS.includes(tag) || l.tag === tag))
      .map((l) => { const own = !!u && l.author === u.uid; let score = (tagN[l.tag] || 0) * 2; words(l.body).forEach((w) => { if (mine.has(w)) score++; });
        return { id: l.id, body: l.body, tag: l.tag, at: l.createdAt, mine: own, score: own ? 0 : score, gold: !!l.gold }; })
      .sort((a, b) => (b.gold ? 1 : 0) - (a.gold ? 1 : 0) || b.at - a.at);
    return J({ letters });
  }
  if (p[0] === "letters" && p.length === 3) {
    if (!u) return E("Please log in.", 401);
    const a = p[2], id = p[1], ref = lref(id);
    let l; try { const s = await getDoc(ref); l = s.exists() ? s.data() : null; } catch { return a === "claim" ? E("Someone found this one first.", 409) : E("That letter is gone.", 404); }
    if (!l || l.removed) return E("That letter is gone.", 404);
    if (a === "report") {
      try { const bt = writeBatch(db); bt.set(doc(db, "letters", id, "reports", u.uid), { at: Date.now() }); bt.update(ref, { reportCount: increment(1) }); await bt.commit(); } catch {}
      return J({ ok: 1 });
    }
    if (a === "claim") {
      if (l.author === u.uid) return E("That's your own letter."); const e = checkText(b.body); if (e) return E(e);
      if (l.claimer) return E("Someone found this one first.", 409);
      try { const bt = writeBatch(db); bt.update(ref, { claimer: u.uid }); bt.set(doc(collection(ref, "messages")), { sender: u.uid, body: b.body.trim(), createdAt: Date.now() }); await bt.commit(); return J({ ok: 1 }); }
      catch { return E("Someone found this one first.", 409); }
    }
    if (a === "remove") {
      if (l.author !== u.uid || l.claimer) return E("You can only take down unclaimed letters of your own.", 403);
      await updateDoc(ref, { removed: true }); return J({ ok: 1 });
    }
    if (l.author !== u.uid && l.claimer !== u.uid) return E("That's not your thread.", 403);
    const ms = await msgsOf(id), kept = l.keepA && l.keepC, mineN = ms.filter((m) => m.sender === u.uid).length, last = ms[ms.length - 1];
    if (a === "message") {
      const e = checkText(b.body); if (e) return E(e);
      if (!last || last.sender === u.uid) return E("Wait for their reply.");
      if (!kept && mineN >= 3) return E("This thread is closed. Keep each other to carry on.");
      await addDoc(collection(ref, "messages"), { sender: u.uid, body: b.body.trim(), createdAt: Date.now() }); return J({ ok: 1 });
    }
    if (a === "keep") {
      if (!mineN || mineN === ms.length) return E("Write back and forth first.");
      const pr = await profile(u);
      await setDoc(doc(db, "letters", id, "reveal", u.uid), { pen: pr.pen, emoji: pr.emoji });
      await updateDoc(ref, l.author === u.uid ? { keepA: true } : { keepC: true }); return J({ ok: 1 });
    }
  }
  if (p[0] === "mine") {
    if (!u) return J({ letters: [] }, 401);
    const [x, y] = await Promise.all([getDocs(query(collection(db, "letters"), where("author", "==", u.uid))), getDocs(query(collection(db, "letters"), where("claimer", "==", u.uid)))]);
    const seen = new Map(); [...x.docs, ...y.docs].forEach((d) => seen.set(d.id, { id: d.id, ...d.data() }));
    const ls = [...seen.values()].filter((l) => !l.removed).sort((m, n) => n.createdAt - m.createdAt);
    const letters = await Promise.all(ls.map(async (l) => {
      const isA = l.author === u.uid, kept = l.keepA && l.keepC, m = l.claimer ? await msgsOf(l.id) : [];
      const myN = m.filter((x) => x.sender === u.uid).length, last = m[m.length - 1];
      let partner = null;
      if (kept) { try { const s = await getDoc(doc(db, "letters", l.id, "reveal", isA ? l.claimer : l.author)); if (s.exists()) partner = { pen: s.data().pen, emoji: s.data().emoji }; } catch {} }
      return { id: l.id, body: l.body, tag: l.tag, role: isA ? "author" : "finder", status: l.claimer ? (kept ? "kept" : "found") : "open",
        msgs: m.map((x) => ({ mine: x.sender === u.uid, body: x.body })), canReply: !!last && last.sender !== u.uid && (kept || myN < 3),
        canKeep: !kept && myN > 0 && myN < m.length, keepMine: isA ? !!l.keepA : !!l.keepC, partner };
    }));
    return J({ letters });
  }
  if (p[0] === "admin") {
    if (!u || !(await isAdmin(u))) return E("Forbidden", 403);
    if (post) {
      const ref = lref(b.id);
      if (b.action === "remove") await updateDoc(ref, { removed: true });
      else if (b.action === "dismiss" || b.action === "restore") {
        const bt = writeBatch(db); (await getDocs(collection(ref, "reports"))).docs.forEach((d) => bt.delete(d.ref));
        bt.update(ref, b.action === "restore" ? { reportCount: 0, removed: false } : { reportCount: 0 }); await bt.commit();
      }
      return J({ ok: 1 });
    }
    const rep = await getDocs(query(collection(db, "letters"), where("reportCount", ">", 0)));
    const n = async (q) => { try { return (await getCountFromServer(q)).data().count; } catch { return 0; } };
    return J({ letters: rep.docs.map((d) => ({ id: d.id, body: d.data().body, tag: d.data().tag, removed: d.data().removed, reports: d.data().reportCount })).sort((m, o) => o.reports - m.reports),
      stats: { users: await n(collection(db, "users")), letters: await n(query(collection(db, "letters"), where("removed", "==", false))), messages: await n(collectionGroup(db, "messages")) } });
  }
  return E("Not found", 404);
}
const realFetch = window.fetch.bind(window);
window.fetch = async (url, opt = {}) => {
  if (typeof url !== "string" || !url.startsWith("/api/")) return realFetch(url, opt);
  const body = opt.body ? JSON.parse(opt.body) : {};
  if ((opt.method || "GET") === "POST") body.__method = "POST";
  try { return await handle(url, body); } catch (e) { console.error(e); return E("Something went wrong. Please try again.", 500); }
};
