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
