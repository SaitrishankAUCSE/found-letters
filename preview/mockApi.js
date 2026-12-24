// In-memory stand-in for the real API, mirroring its rules. Data resets on reload.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const H = 36e5, now = Date.now();
const users = [
  { id: 1, email: "demo@demo.com", pass: "demo1234", pen: "demo", emoji: "🦊", verified: true, points: 120, gold: 1, awards: {} },
  { id: 2, email: "mira@x.com", pass: "x", pen: "mira", emoji: "🐙", verified: true, onboarding: { hereFor: ["deep"], moods: ["kind", "lonely"], interests: ["Books", "Travel"], style: "long", line: "Slow mornings, long letters.", done: true } },
  { id: 3, email: "seed@local", pass: "!", pen: "wallkeeper", emoji: "🌙", verified: true },
];
let nid = 100, sess = null;
const letters = [], messages = [], reports = [], chatMsgs = [], notifications = [];
const blocks = [], hides = [], reactions = [];
const blockedEither = (a, b) => !!a && !!b && blocks.some((x) => (x.blocker === a && x.blocked === b) || (x.blocker === b && x.blocked === a));
const iBlocked = (a, b) => blocks.some((x) => x.blocker === a && x.blocked === b);
// One row per recipient + letter + type; a fresh reply refreshes it unread.
const notify = (recipient, actor, type, letter) => { if (!recipient || recipient === actor) return;
  const old = notifications.find((n) => n.recipient === recipient && n.letterId === letter && n.type === type);
  if (old) { old.actor = actor; old.createdAt = Date.now(); old.readAt = null; }
  else notifications.push({ id: nid++, recipient, actor, type, letterId: letter, createdAt: Date.now(), readAt: null }); };
const friendships = [{ requester: 2, addressee: 1, status: "pending", createdAt: now - H }];
const L = (o) => { const l = { id: nid++, claimer: null, ka: false, kc: false, removed: false, evergreen: false, at: now - H, ...o }; letters.push(l); return l; };
const M = (letter, sender, body) => messages.push({ id: nid++, letter, sender, body });
[["kind", "I found a single red glove on the bridge. I hope whoever lost it has the other one."], ["random", "To the person in seat 14C on the night train: you left a book with the last page folded. I finished it. It was good."],
 ["funny", "Your neighbor's cat is not lost. It has simply chosen you."], ["advice", "If you're reading this on a Monday, you're doing better than you think."],
 ["funny", "I bought two mangoes today and ate one on the way home. No regrets."], ["lonely", "It's quiet tonight. If you're up late too, hello from the other side of the screen."]]
  .forEach(([tag, body], i) => L({ author: 3, tag, body, evergreen: true, at: now - (i + 1) * H }));
L({ author: 2, tag: "lonely", body: "Moved cities last month. The hardest part is not having a usual coffee place yet." });
L({ author: 2, tag: "advice", body: "Write down one thing you did well today, however small. It adds up." });
L({ author: 1, tag: "random", body: "If you're up late coding, I hope your bug is a typo." });
const k = L({ author: 2, tag: "kind", body: "I rewrote my to-do list as a list of things I'm proud of. It's longer.", claimer: 1, ka: true, kc: true, at: now - 30 * H });
M(k.id, 1, "That's the best idea I've heard this week. I'm stealing it."); M(k.id, 2, "Please do! What's the first thing on yours?"); M(k.id, 1, "Finishing this website."); M(k.id, 2, "A good one. 🙂");
const t = L({ author: 1, tag: "funny", body: "Does anyone else miss the sound of dial-up?", claimer: 2, at: now - 5 * H });
M(t.id, 2, "Every single day. The handshake screech was oddly comforting.");
const spam = L({ author: 2, tag: "random", body: "Check out my amazing offer, totally free, message me!" });
reports.push({ letter: spam.id, by: 3 }, { letter: spam.id, by: 1 });

const gl = (l) => (l.gold && (l.goldUntil || 0) > Date.now()) ? 1 : 0;
const PO = { guess: 5, match: 5, six: 4 };
const today = () => new Date().toISOString().slice(0, 10);
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });
const E = (m, s = 400) => J({ error: m }, s);
const cur = () => users.find((u) => u.id === sess);
const words = (t) => new Set(t.toLowerCase().match(/[a-z]{5,}/g) || []);
const check = (t) => { t = String(t || "").trim(); if (t.length < 5) return "Say a little more."; if (t.length > 280) return "Keep it under 280 characters.";
  if (/https?:|www\.|\.com\b|@\w+\.|\d{7,}/i.test(t)) return "No links, emails or phone numbers, please."; if (/idiot|stupid|hate you|kill|ugly|loser/i.test(t)) return "Please keep it kind."; return ""; };
const repN = (id) => new Set(reports.filter((r) => r.letter === id).map((r) => r.by)).size;
const TAGS = ["kind", "funny", "random", "advice", "lonely"];

async function handle(url, b) {
  const [path, qs] = url.split("?"), p = path.replace(/^\/api\//, "").split("/"), u = cur();
  if (p[0] === "me") return J({ user: u ? { pen: u.pen, emoji: u.emoji, verified: !!u.verified, onboarding: u.onboarding || null, notifyPrefs: { replies: u.notifyPrefs?.replies !== false, keeps: u.notifyPrefs?.keeps !== false, reactions: u.notifyPrefs?.reactions !== false }, safety: { verifiedOnly: !!u.safety?.verifiedOnly }, streak: u.streak || null } : null });
  if (p[0] === "auth") {
    const a = p[1];
    if (a === "logout") { sess = null; return J({ ok: 1 }); }
    if (a === "onboarding") {
      if (!u) return E("Please log in.", 401);
      if (b.dismiss === true) { if (!u.onboarding?.done) u.onboarding = { ...(u.onboarding || {}), done: false, dismissedAt: Date.now() }; return J({ ok: 1 }); }
      const line = String(b.line || "").trim();
      if (line.length > 80) return E("Keep your one line under 80 characters.");
      if (/https?:|www\.|\.com\b|@\w+\.|\d{7,}/i.test(line)) return E("No links, emails or phone numbers in your one line, please.");
      const pick = (v, ok, max) => (Array.isArray(v) ? [...new Set(v.filter((x) => ok.includes(x)))].slice(0, max) : []);
      u.onboarding = { hereFor: pick(b.hereFor, ["friends","deep","vent","advice","fun"], 3), moods: pick(b.moods, TAGS, 5),
        interests: pick(b.interests, ["Music","Movies","Gym","Books","Travel","Tech","Food","Art","Sports","Study"], 6),
        style: ["short","long","funny","serious"].includes(b.style) ? b.style : "", line, done: true, at: Date.now() };
      return J({ ok: 1, onboarding: u.onboarding });
    }
    if (a === "notify-prefs") { if (!u) return E("Please log in.", 401); u.notifyPrefs = { replies: b.replies !== false, keeps: b.keeps !== false, reactions: b.reactions !== false }; return J({ ok: 1, notifyPrefs: u.notifyPrefs }); }
    if (a === "safety-prefs") { if (!u) return E("Please log in.", 401); u.safety = { verifiedOnly: b.verifiedOnly === true }; return J({ ok: 1, safety: u.safety }); }
    if (a === "profile") { if (!u) return E("Please log in.", 401); if (!["🦊","🐙","🌵","🪁","🍋","🦉","🌙","🐝"].includes(b.emoji)) return E("Pick an icon."); u.emoji = b.emoji; return J({ ok: 1 }); }
    if (["forgot", "reset", "verify", "resend"].includes(a)) return J({ ok: 1 });
    if (a === "delete") { if (u) { users.splice(users.indexOf(u), 1); sess = null; } return J({ ok: 1 }); }
    const email = String(b.email || "").trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) return E("Enter a valid email.");
    if (a === "login") { const f = users.find((x) => x.email === email && x.pass === b.password); if (!f) return E("Wrong email or password. Try demo@demo.com / demo1234.", 401); sess = f.id; return J({ ok: 1 }); }
    if (a === "signup") {
      const pen = String(b.pen || "").trim();
      if (!/^[A-Za-z0-9_]{3,16}$/.test(pen)) return E("Pen name: 3 to 16 letters, numbers or underscores.");
      if (String(b.password || "").length < 8) return E("Password needs at least 8 characters.");
      if (users.some((x) => x.email === email || x.pen.toLowerCase() === pen.toLowerCase())) return E("That email or pen name is taken.", 409);
      const n = { id: nid++, email, pass: b.password, pen, emoji: b.emoji || "🦊", verified: true, points: 0, gold: 0, awards: {} }; users.push(n); sess = n.id; return J({ ok: 1 });
    }
  }
  if (p[0] === "safety") {
    if (!u) return E("Please log in.", 401);
    if (b.__method !== "POST") {
      return J({
        blocks: blocks.filter((x) => x.blocker === u.id).map((x) => ({ id: String(x.blocked), label: x.label || "Someone you blocked", at: x.at })),
        friendBlocks: [],
        hides: hides.filter((x) => x.user === u.id).map((x) => String(x.letter)),
      });
    }
    if (b.action === "hide" || b.action === "block-letter") {
      const l = letters.find((x) => x.id === Number(b.letterId) && !x.removed);
      if (!l) return E("That letter is gone.", 404);
      const other = l.author === u.id ? l.claimer : l.author;
      if (!other || other === u.id) return E("There's no one else on this letter.");
      if (b.action === "hide") { if (!hides.some((x) => x.user === u.id && x.letter === l.id)) hides.push({ user: u.id, letter: l.id }); }
      else if (!iBlocked(u.id, other)) blocks.push({ blocker: u.id, blocked: other, label: String(b.label || "").slice(0, 40) || "Someone you blocked", at: Date.now() });
      return J({ ok: 1 });
    }
    if (b.action === "unhide") { const i = hides.findIndex((x) => x.user === u.id && x.letter === Number(b.letterId)); if (i >= 0) hides.splice(i, 1); return J({ ok: 1 }); }
    if (b.action === "unhide-all") { for (let i = hides.length - 1; i >= 0; i--) if (hides[i].user === u.id) hides.splice(i, 1); return J({ ok: 1 }); }
    if (b.action === "unblock" || b.action === "unblock-friend") {
      const i = blocks.findIndex((x) => x.blocker === u.id && x.blocked === Number(b.id));
      if (i >= 0) blocks.splice(i, 1);
      return J({ ok: 1 });
    }
    if (b.action === "block-friend") {
      const other = Number(b.id);
      if (!other || other === u.id) return E("Pick someone else.");
      if (!iBlocked(u.id, other)) blocks.push({ blocker: u.id, blocked: other, label: String(b.label || "").slice(0, 40) || "Someone you blocked", at: Date.now() });
      for (let i = friendships.length - 1; i >= 0; i--) { const f = friendships[i]; if ((f.requester === u.id && f.addressee === other) || (f.requester === other && f.addressee === u.id)) friendships.splice(i, 1); }
      return J({ ok: 1 });
    }
    return E("Not found", 404);
  }
  if (p[0] === "notifications") {
    if (!u) return E("Please log in.", 401);
    if (b.__method === "POST") {
      if (b.action === "readAll") notifications.forEach((n) => { if (n.recipient === u.id && !n.readAt) n.readAt = Date.now(); });
      else if (b.action === "read") { const n = notifications.find((x) => x.id === Number(b.id) && x.recipient === u.id); if (n && !n.readAt) n.readAt = Date.now(); }
      else return E("Not found", 404);
      return J({ ok: 1 });
    }
    return J({ notifications: notifications.filter((n) => n.recipient === u.id).sort((x, y) => y.createdAt - x.createdAt).slice(0, 50)
      .map((n) => ({ id: String(n.id), type: n.type, letterId: String(n.letterId), createdAt: n.createdAt, readAt: n.readAt })) });
  }
  if (p[0] === "letters" && p.length === 1) {
    if (!u && b.__method === "POST") return E("Please log in.", 401);
    if (b.__method === "POST") {
      const e = check(b.body) || (TAGS.includes(b.tag) ? "" : "Pick a mood."); if (e) return E(e);
      if (letters.filter((l) => l.author === u.id && now2() - l.at < 864e5).length >= 3) return E("That's three letters today. Come back tomorrow.", 429);
      const wantGold = b.gold === true;
      if (wantGold && (u.gold || 0) < 1) return E("You have no Gold Stamps yet. Buy one in the Post Office.", 402);
      const nl = L({ author: u.id, body: b.body.trim(), tag: b.tag, at: now2(), ...(typeof b.promptDay === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.promptDay) ? { promptDay: b.promptDay } : {}), ...(u.safety?.verifiedOnly ? { verifiedOnly: true } : {}), ...(wantGold ? { gold: true, goldUntil: Date.now() + 3 * 864e5 } : {}) });
      if (wantGold) u.gold -= 1;
      return J({ ok: 1, id: nl.id });
    }
    const tag = new URLSearchParams(qs || "").get("tag"), uid = u?.id || 0, tagN = {}, mine = new Set();
    if (u) letters.filter((l) => l.author === u.id || l.claimer === u.id).forEach((l) => { tagN[l.tag] = (tagN[l.tag] || 0) + 1; words(l.body).forEach((w) => mine.add(w)); });
    const rows = letters.filter((l) => !l.claimer && !l.removed && repN(l.id) < 3 && (!TAGS.includes(tag) || l.tag === tag) && !(u && iBlocked(u.id, l.author)) && !(u && hides.some((x) => x.user === u.id && x.letter === l.id))).sort((a, c) => (gl(c) - gl(a)) || c.at - a.at).map((l) => {
      let score = (tagN[l.tag] || 0) * 2 + (u?.onboarding?.moods?.includes(l.tag) ? 3 : 0); words(l.body).forEach((w) => { if (mine.has(w)) score++; });
      return { id: l.id, body: l.body, gold: gl(l) === 1, goldUntil: l.goldUntil || 0, tag: l.tag, at: l.at, mine: l.author === uid, verifiedOnly: !!l.verifiedOnly, score: l.author === uid ? 0 : score };
    });
    return J({ letters: rows });
  }
  if (p[0] === "letters" && p[2] === "gold") {
    if (!u) return E("Please log in.", 401);
    u.gold ||= 0;
    const l = letters.find((x) => x.id === Number(p[1]));
    if (!l || l.author !== u.id || l.claimer || l.removed) return E("You can only place gold on your own open letter.", 403);
    if (gl(l)) return E("This letter already has gold.", 409);
    if (u.gold < 1) return E("You have no Gold Stamps yet. Buy one in the Post Office.", 402);
    l.gold = true; l.goldUntil = Date.now() + 3 * 864e5; u.gold -= 1; return J({ ok: 1 });
  }
  if (p[0] === "letters" && p.length === 3) {
    if (!u) return E("Please log in.", 401);
    const l = letters.find((x) => x.id === Number(p[1]) && !x.removed); if (!l) return E("That letter is gone.", 404);
    const a = p[2], ms = messages.filter((m) => m.letter === l.id);
    const rxOf = () => { const counts = { heart: 0, moved: 0, laughed: 0, hug: 0 };
      reactions.filter((r) => r.letter === l.id).forEach((r) => { if (r.type in counts) counts[r.type]++; });
      return { counts, mine: reactions.find((r) => r.letter === l.id && r.user === u.id)?.type || "" }; };
    if (a === "reactions") {
      if (l.claimer && l.author !== u.id && l.claimer !== u.id) return E("That letter is gone.", 404);
      return J(rxOf());
    }
    if (a === "react") {
      if (l.author === u.id) return E("That's your own letter — reactions are for other people's letters.");
      if (!["heart","moved","laughed","hug"].includes(b.type)) return E("Pick a reaction.");
      if (l.claimer && l.claimer !== u.id) return E("That letter is gone.", 404);
      if (blockedEither(u.id, l.author)) return E("This thread is closed.", 403);
      if (hides.some((x) => x.user === u.id && x.letter === l.id)
        || reports.some((r) => r.letter === l.id && r.by === u.id) || repN(l.id) >= 3)
        return E("That letter is gone.", 404);
      if (l.verifiedOnly && !u.verified) return E("The writer only accepts replies from verified emails. Verify yours from Settings first.", 403);
      const cur = reactions.find((r) => r.letter === l.id && r.user === u.id);
      if (cur && cur.type === b.type) reactions.splice(reactions.indexOf(cur), 1);
      else if (cur) { cur.type = b.type; notify(l.author, u.id, "reaction", l.id); }
      else { reactions.push({ letter: l.id, user: u.id, type: b.type }); notify(l.author, u.id, "reaction", l.id); }
      return J({ ok: 1, ...rxOf() });
    }
    if (a === "report") {
      if (l.author === u.id) return E("That's your own letter — take it down instead if you don't want it in the sky.");
      const already = reports.some((r) => r.letter === l.id && r.by === u.id);
      if (!already) reports.push({ letter: l.id, by: u.id, reason: ["spam","unkind","personal","other"].includes(b.reason) ? b.reason : "other" });
      if (!hides.some((x) => x.user === u.id && x.letter === l.id)) hides.push({ user: u.id, letter: l.id });
      return J({ ok: 1, ...(already ? { already: true } : {}) });
    }
    if (a === "claim") {
      if (l.author === u.id) return E("That's your own letter."); const e = check(b.body); if (e) return E(e);
      if (l.claimer) return E("Someone found this one first.", 409);
      if (blockedEither(u.id, l.author)) return E("This thread is closed.", 403);
      if (l.verifiedOnly && !u.verified) return E("The writer only accepts replies from verified emails. Verify yours from Settings, then catch this letter.", 403);
      l.claimer = u.id; M(l.id, u.id, b.body.trim()); notify(l.author, u.id, "caught", l.id); return J({ ok: 1 });
    }
    if (a === "remove") { if (l.author !== u.id || l.claimer) return E("You can only take down unclaimed letters of your own.", 403); l.removed = true; return J({ ok: 1 }); }
    if (l.author !== u.id && l.claimer !== u.id) return E("That's not your thread.", 403);
    if ((a === "message" || a === "keep") && blockedEither(u.id, l.author === u.id ? l.claimer : l.author)) return E("This thread is closed. Unblock in Settings → Safety if that was a mistake.", 403);
    const kept = l.ka && l.kc, mineN = ms.filter((m) => m.sender === u.id).length, last = ms[ms.length - 1];
    if (a === "message") {
      const e = check(b.body); if (e) return E(e); if (!last || last.sender === u.id) return E("Wait for their reply.");
      if (!kept && mineN >= 3) return E("This thread is closed. Keep each other to carry on."); M(l.id, u.id, b.body.trim()); notify(l.author === u.id ? l.claimer : l.author, u.id, "reply", l.id); return J({ ok: 1 });
    }
    if (a === "keep") { if (!mineN || mineN === ms.length) return E("Write back and forth first."); const otherKept = l.author === u.id ? l.kc : l.ka; if (l.author === u.id) l.ka = true; else l.kc = true; notify(l.author === u.id ? l.claimer : l.author, u.id, otherKept ? "kept" : "keep", l.id); return J({ ok: 1 }); }
  }
  if (p[0] === "mine") {
    if (!u) return J({ letters: [] }, 401);
    const out = letters.filter((l) => (l.author === u.id || l.claimer === u.id) && !l.removed && !(l.claimer && iBlocked(u.id, l.author === u.id ? l.claimer : l.author))).sort((a, c) => c.at - a.at).map((l) => {
      const m = messages.filter((x) => x.letter === l.id), isA = l.author === u.id, kept = l.ka && l.kc, myN = m.filter((x) => x.sender === u.id).length, last = m[m.length - 1];
      const other = users.find((x) => x.id === (isA ? l.claimer : l.author));
      const rx = reactions.filter((r) => r.letter === l.id);
      const counts = { heart: 0, moved: 0, laughed: 0, hug: 0 };
      rx.forEach((r) => { if (r.type in counts) counts[r.type]++; });
      return { id: l.id, body: l.body, tag: l.tag, at: l.at || null, promptDay: l.promptDay || null, gold: gl(l) === 1, role: isA ? "author" : "finder", status: l.claimer ? (kept ? "kept" : "found") : "open",
        reactions: { counts, mine: rx.find((r) => r.user === u.id)?.type || "" },
        msgs: m.map((x) => ({ mine: x.sender === u.id, body: x.body })), canReply: !!last && last.sender !== u.id && (kept || myN < 3),
        canKeep: !kept && myN > 0 && myN < m.length, keepMine: isA ? l.ka : l.kc, canBlock: !!l.claimer, partner: kept && other ? { pen: other.pen, emoji: other.emoji, interests: other.onboarding?.interests || [], style: other.onboarding?.style || "", line: other.onboarding?.line || "" } : null };
    });
    return J({ letters: out });
  }
  if (p[0] === "friends") {
    if (!u) return E("Please log in.", 401);
    const rel = (id) => { const f = friendships.find((x) => (x.requester === u.id && x.addressee === id) || (x.addressee === u.id && x.requester === id)); if (!f) return "none"; if (f.status === "accepted") return "friend"; return f.requester === u.id ? "outgoing" : "incoming"; };
    const card = (x) => ({ id: x.id, pen: x.pen, emoji: x.emoji });
    const people = (cond) => friendships.filter((f) => !iBlocked(u.id, f.requester === u.id ? f.addressee : f.requester)).filter(cond).map((f) => users.find((x) => x.id === (f.requester === u.id ? f.addressee : f.requester))).filter(Boolean).map(card);
    if (!p[1]) {
      const term = (new URLSearchParams(qs || "").get("q") || "").trim().toLowerCase();
      const results = term.length >= 2 ? users.filter((x) => x.id !== u.id && !iBlocked(u.id, x.id) && x.pen.toLowerCase().startsWith(term)).slice(0, 10).map((x) => ({ ...card(x), rel: rel(x.id) })) : [];
      const usedToday = u.lastFriendReqDay === today();
      return J({ friends: people((f) => f.status === "accepted"), incoming: people((f) => f.status === "pending" && f.addressee === u.id), outgoing: people((f) => f.status === "pending" && f.requester === u.id), results, canRequestToday: !usedToday });
    }
    const id = Number(b.id), other = users.find((x) => x.id === id);
    if (!other || id === u.id) return E("Pick someone else.");
    if (p[1] === "request") {
      if (blockedEither(u.id, id)) return E("Couldn't send the request. They may not be accepting requests.", 403);
      if (rel(id) !== "none") return E("You're already connected or a request is pending.", 409);
      if (u.lastFriendReqDay === today()) return E("You can send only one friend request per day. Try again tomorrow.", 429);
      friendships.push({ requester: u.id, addressee: id, status: "pending", createdAt: Date.now() });
      u.lastFriendReqDay = today();
      return J({ ok: 1 });
    }
    if (p[1] === "accept") { if (blockedEither(u.id, id)) return E("This request is closed.", 403); const f = friendships.find((x) => x.requester === id && x.addressee === u.id && x.status === "pending"); if (f) f.status = "accepted"; return J({ ok: 1 }); }
    if (p[1] === "decline") { const i = friendships.findIndex((x) => x.requester === id && x.addressee === u.id && x.status === "pending"); if (i >= 0) friendships.splice(i, 1); return J({ ok: 1 }); }
    if (p[1] === "remove") { for (let i = friendships.length - 1; i >= 0; i--) { const f = friendships[i]; if ((f.requester === u.id && f.addressee === id) || (f.requester === id && f.addressee === u.id)) friendships.splice(i, 1); } return J({ ok: 1 }); }
    return E("Not found", 404);
  }
  if (p[0] === "chat") {
    if (!u) return E("Please log in.", 401);
    const isFr = (id) => friendships.some((f) => f.status === "accepted" && ((f.requester === u.id && f.addressee === id) || (f.addressee === u.id && f.requester === id)));
    const cidOf = (a, c) => (a < c ? `${a}_${c}` : `${c}_${a}`);
    if (b.__method === "POST") {
      const other = Number(b.with), clean = String(b.body || "").trim();
      if (blockedEither(u.id, other)) return E("This chat is closed. Unblock in Settings → Safety if that was a mistake.", 403);
      if (!other || !isFr(other)) return E("Only accepted friends can chat.", 403);
      if (!clean || clean.length > 1000) return E("Type a message (1–1,000 characters).");
      const at = Date.now();
      chatMsgs.push({ id: nid++, cid: cidOf(u.id, other), sender: u.id, body: clean, at });
      return J({ ok: 1, chatId: cidOf(u.id, other), at });
    }
    const withId = Number(new URLSearchParams(qs || "").get("with") || 0);
    if (withId) {
      if (blockedEither(u.id, withId)) return E("This chat is closed. Unblock in Settings → Safety if that was a mistake.", 403);
      if (!isFr(withId)) return E("Only accepted friends can chat.", 403);
      const pr = users.find((x) => x.id === withId) || { id: withId, pen: "friend", emoji: "🙂" };
      const cid = cidOf(u.id, withId);
      return J({ chatId: cid, partner: { id: pr.id, pen: pr.pen, emoji: pr.emoji }, messages: chatMsgs.filter((m) => m.cid === cid).map((m) => ({ id: m.id, mine: m.sender === u.id, body: m.body, at: m.at })) });
    }
    const friends = friendships.filter((f) => f.status === "accepted" && (f.requester === u.id || f.addressee === u.id) && !iBlocked(u.id, f.requester === u.id ? f.addressee : f.requester))
      .map((f) => users.find((x) => x.id === (f.requester === u.id ? f.addressee : f.requester))).filter(Boolean);
    const threads = friends.map((f) => {
      const cid = cidOf(u.id, f.id), ms = chatMsgs.filter((m) => m.cid === cid), last = ms[ms.length - 1];
      return { id: f.id, chatId: cid, pen: f.pen, emoji: f.emoji, lastMessage: last?.body || "", lastAt: last?.at || 0, lastMine: last?.sender === u.id };
    });
    return J({ threads });
  }
  if (p[0] === "post-office") {
    if (!u) return E("Please log in.", 401);
    u.points ||= 0; u.gold ||= 0; u.awards ||= {};
    const state = () => ({ points: u.points, gold: u.gold, awards: u.awards });
    if (p[1] === "award" && b.__method === "POST") {
      const amt = PO[b.game]; if (!amt) return E("Unknown game.");
      if (u.awards[b.game] === today()) return E("You already earned this today. Come back tomorrow.", 409);
      u.awards[b.game] = today(); u.points += amt; return J({ ok: 1 });
    }
    if (p[1] === "buy-gold" && b.__method === "POST") {
      if (u.points < 100) return E("You need 100 Stamps for a Gold Stamp.");
      u.points -= 100; u.gold += 1; return J({ ok: 1 });
    }
    return J(state());
  }
  return E("Not found", 404);
}
const now2 = () => Date.now();
const realFetch = window.fetch.bind(window);
window.fetch = async (url, opt = {}) => {
  if (typeof url !== "string" || !url.startsWith("/api/")) return realFetch(url, opt);
  await sleep(140);
  const body = opt.body ? JSON.parse(opt.body) : {};
  if ((opt.method || "GET") === "POST") body.__method = "POST";
  return handle(url, body);
};
