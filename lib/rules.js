export const TAGS = ["kind", "funny", "random", "advice", "lonely"];
export const EMOJI = ["🦊", "🐙", "🌵", "🪁", "🍋", "🦉", "🌙", "🐝"];
export const BAD = ["idiot", "stupid", "hate you", "kill", "ugly", "loser"];
export function checkText(t) {
  t = String(t || "").trim();
  if (t.length < 5) return "Say a little more.";
  if (t.length > 280) return "Keep it under 280 characters.";
  if (/https?:|www\.|\.com\b|@\w+\.|\d{7,}/i.test(t)) return "No links, emails or phone numbers, please.";
  if (BAD.some((w) => t.toLowerCase().includes(w))) return "Please keep it kind.";
  return "";
}
export function checkChatText(t) {
  t = String(t || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  if (t.length < 1) return "Type a message first.";
  if (t.length > 1000) return "Keep messages under 1,000 characters.";
  if (/javascript:|data:text\/html/i.test(t)) return "That message contains unsafe content.";
  if (BAD.some((w) => t.toLowerCase().includes(w))) return "Please keep it kind.";
  return "";
}
