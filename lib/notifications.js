// In-app notifications: one shared vocabulary for the UI, the API checks and
// firestore.rules. A notification carries only a type + letter ref; the words
// are rendered here, so an actor can never inject text or reveal who they are.
// Wording stays anonymous ("Someone…") even for a mutual keep — pen names are
// revealed in My people, not in the bell.
export const NOTIF_TYPES = ["caught", "reply", "keep", "kept", "reaction"];

// Settings categories. A category switched off is hidden from the bell count
// and the list (display-side: the actor cannot read the recipient's private
// settings, so creation cannot check them — and must never block the reply).
export const NOTIF_CATEGORIES = [
  ["replies", "Catches and replies", "When someone catches your letter or writes back."],
  ["keeps", "Keeps", "When someone wants to keep you, or you keep each other."],
  ["reactions", "Reactions", "When someone reacts to a letter you left."],
];
export const categoryOf = (type) => (type === "keep" || type === "kept" ? "keeps" : type === "reaction" ? "reactions" : "replies");
export const DEFAULT_NOTIFY_PREFS = { replies: true, keeps: true, reactions: true };

export function cleanNotifyPrefs(b) {
  const src = b && typeof b === "object" ? b : {};
  return { replies: src.replies !== false, keeps: src.keeps !== false, reactions: src.reactions !== false };
}
export const notifyPrefsOf = (u) => cleanNotifyPrefs(u && u.notifyPrefs);
export const notifVisible = (n, prefs) => !!n && NOTIF_TYPES.includes(n.type) && cleanNotifyPrefs(prefs)[categoryOf(n.type)];

// One notification per person + letter + type. A fresh reply reuses the same
// doc and marks it unread again, so a busy thread never spams the list.
export const notifId = (recipientAid, letterId, type) => `${recipientAid}_${letterId}_${type}`;

export const NOTIF_COPY = {
  caught: { icon: "✉️", title: "Someone caught your letter", body: "They wrote back. Your thread is open." },
  reply: { icon: "💬", title: "Someone replied to your letter", body: "It's your turn to write back." },
  keep: { icon: "🤝", title: "Someone wants to keep you", body: "Keep them back and your pen names are revealed." },
  kept: { icon: "💛", title: "You kept each other", body: "Pen names are revealed in My people." },
  reaction: { icon: "❤️", title: "Someone reacted to your letter", body: "A quiet reaction — no reply needed." },
};
export const notifCopy = (type) => NOTIF_COPY[type] || NOTIF_COPY.reply;
export const notifHref = (n) => (n && n.letterId ? `/mine?thread=${encodeURIComponent(n.letterId)}` : "/mine");

export const badgeLabel = (count) => (count > 9 ? "9+" : String(Math.max(0, count || 0)));
export const unreadCount = (list, prefs) =>
  (Array.isArray(list) ? list : []).filter((n) => notifVisible(n, prefs) && !n.readAt).length;

export function relativeTime(at, now = Date.now()) {
  const s = Math.max(0, Math.floor((now - (at || now)) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return m + "m ago";
  const h = Math.floor(m / 60);
  if (h < 24) return h + "h ago";
  const d = Math.floor(h / 24);
  if (d < 7) return d + "d ago";
  return new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

// Newest first, visible categories only, capped for display.
export function sortNotifications(list, prefs, cap = 50) {
  return (Array.isArray(list) ? list : [])
    .filter((n) => notifVisible(n, prefs))
    .slice()
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, cap);
}
