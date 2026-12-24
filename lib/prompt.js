// Daily prompt + writing streak: one shared vocabulary for the UI, the API
// checks and firestore.rules. The prompt is chosen by the calendar date
// alone, so everyone sees the same one on the same day and it rotates
// through the whole list before any prompt repeats. Dates are the reader's
// local date — a letter written at 11pm counts for that evening, not for
// whatever day it is in UTC.

// [prompt, mood] — written as invitations, not assignments. A good prompt
// here is one a stranger can answer honestly in two or three sentences.
export const PROMPTS = [
  ["What is something small that went right today, that nobody else noticed?", "kind"],
  ["Write to the version of you from a year ago. What do they need to hear?", "advice"],
  ["What sound instantly takes you back to a place you miss?", "random"],
  ["Tell a stranger about a meal you still think about.", "random"],
  ["What are you carrying quietly that you wish someone would ask about?", "lonely"],
  ["Describe the kindest thing a stranger ever did for you.", "kind"],
  ["What is the funniest misunderstanding you have ever been part of?", "funny"],
  ["If today had a title, like a chapter in a book, what would it be?", "random"],
  ["What is one thing you are slowly getting better at?", "advice"],
  ["Write about a place that feels like yours, even if you don't own it.", "kind"],
  ["What do you wish people understood about your quiet days?", "lonely"],
  ["Tell us about a small victory that felt much bigger than it looked.", "kind"],
  ["What is a song you can never skip, and what does it hold for you?", "random"],
  ["What advice would you give someone starting the thing you started?", "advice"],
  ["Describe a stranger you still remember, years later.", "random"],
  ["What is the most ordinary moment you would happily relive?", "kind"],
  ["What made you laugh recently when you really needed it?", "funny"],
  ["Write about something you are learning to let go of.", "lonely"],
  ["What does a good morning look like for you, honestly?", "random"],
  ["Tell a stranger one thing you are proud of but rarely say out loud.", "kind"],
  ["What is a question you wish someone would ask you?", "lonely"],
  ["Describe your favourite corner of your home and why it's yours.", "random"],
  ["What is the best piece of advice you ignored, then wished you hadn't?", "advice"],
  ["Write about a friendship that changed you, even a little.", "kind"],
  ["What is something you believed as a child that still makes you smile?", "funny"],
  ["What are you looking forward to, even if it's small?", "kind"],
  ["Tell us about a night you couldn't sleep and what you thought about.", "lonely"],
  ["What is a smell that means home to you?", "random"],
  ["What would you do with one completely free afternoon?", "random"],
  ["Write to someone who is having the kind of day you had last week.", "kind"],
  ["What is a habit you are quietly trying to build?", "advice"],
  ["Describe a time you felt completely out of place — and how it ended.", "funny"],
  ["What is one sentence you need to hear today? Write it for someone else too.", "kind"],
  ["What part of your routine secretly keeps you going?", "random"],
  ["Tell a stranger about a book, film or song that found you at the right time.", "random"],
  ["What do you do when the house feels too quiet?", "lonely"],
  ["Write about a mistake that taught you something useful.", "advice"],
  ["What is the nicest compliment you have ever received?", "kind"],
  ["Describe the view from a window you know well.", "random"],
  ["What is something you do differently from everyone in your family?", "funny"],
  ["What are you waiting for, and how is the waiting going?", "lonely"],
  ["Tell us about a teacher, coach or elder who believed in you.", "kind"],
  ["What is one thing you want to remember about this season of your life?", "random"],
  ["Write about a journey — long or short — that stayed with you.", "random"],
  ["What helps you on the days when motivation is nowhere to be found?", "advice"],
  ["What is a tiny luxury you refuse to give up?", "funny"],
  ["Describe a moment when you felt truly understood.", "kind"],
  ["What is something you have never told anyone, that is safe to tell a stranger?", "lonely"],
  ["Write about the last thing that made you stop and look twice.", "random"],
  ["What would your younger self be surprised to learn about you now?", "advice"],
  ["Tell a stranger about your favourite way to waste ten minutes.", "funny"],
  ["What is one kind thing you could do tomorrow that costs nothing?", "kind"],
  ["Describe a rainy day you actually enjoyed.", "random"],
  ["What do you miss about a place you no longer live?", "lonely"],
  ["Write about a skill you wish you had started earlier.", "advice"],
  ["What is the best thing about the age you are right now?", "kind"],
  ["Tell us about a pet, or an animal you met once and never forgot.", "funny"],
  ["What is a tradition, big or tiny, that you want to keep?", "random"],
  ["Write to the stranger who will read this on a hard day.", "kind"],
  ["What is something you are still figuring out, and that's okay?", "advice"],
  ["Describe a meal you cooked that you were proud of — or one that went wrong.", "funny"],
  ["What does rest actually look like for you?", "lonely"],
  ["Tell a stranger about a road, street or path you know by heart.", "random"],
  ["What is a fear you have slowly outgrown?", "advice"],
  ["Write about a time someone's words arrived exactly when you needed them.", "kind"],
  ["What is the strangest dream you can still remember?", "random"],
  ["What do you wish you could ask your future self?", "lonely"],
  ["Describe a celebration that was small but perfect.", "kind"],
  ["What is one thing you do now that your past self would thank you for?", "advice"],
  ["Tell us about a hobby you love that nobody around you understands.", "funny"],
  ["Write about a goodbye that turned out to be a beginning.", "lonely"],
  ["What is the first thing you notice when you enter a new place?", "random"],
  ["What would you put in a letter to be opened ten years from now?", "kind"],
];

// Local calendar day as YYYY-MM-DD. Built from local parts, never from
// toISOString(), which would flip the day at UTC midnight instead.
export function dayKey(date = new Date()) {
  const y = date.getFullYear(), m = String(date.getMonth() + 1).padStart(2, "0"), d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
export const isDayKey = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + "T00:00:00Z"));
// Whole days since the epoch for a day key, computed in UTC so daylight
// saving and timezone offsets can never make a day 23 or 25 hours long.
export const dayNumber = (key) => Math.floor(Date.parse(key + "T00:00:00Z") / 864e5);

export function promptForDay(key) {
  const idx = ((dayNumber(key) % PROMPTS.length) + PROMPTS.length) % PROMPTS.length;
  const [text, mood] = PROMPTS[idx];
  return { text, mood, day: key, index: idx };
}
export const todaysPrompt = (date = new Date()) => promptForDay(dayKey(date));

// A day key sent by a client is trusted only within a day of the server's
// UTC date, so timezones either side of midnight both work but nobody can
// backdate a streak into last month.
export function plausibleDayKey(v, now = Date.now()) {
  if (!isDayKey(v)) return null;
  const utcToday = Math.floor(now / 864e5);
  return Math.abs(dayNumber(v) - utcToday) <= 1 ? v : null;
}

// ---- Streak ----
// Stored privately on the user doc: { lastWriteDay, days, best }.
// A streak is consecutive local days with at least one letter written.
export function cleanStreak(v) {
  if (!v || typeof v !== "object" || !isDayKey(v.lastWriteDay)) return null;
  const days = Number.isInteger(v.days) && v.days >= 1 && v.days <= 100000 ? v.days : null;
  if (!days) return null;
  const best = Number.isInteger(v.best) && v.best >= days && v.best <= 100000 ? v.best : days;
  return { lastWriteDay: v.lastWriteDay, days, best };
}

// Fold a letter written on `key` into the stored streak. Same day again:
// unchanged. Yesterday: one more. Anything older (or a first letter): back
// to one, with the best kept. Returns { streak, counted } where counted
// means today newly joined the streak.
export function nextStreak(prev, key) {
  const old = cleanStreak(prev);
  if (!old) return { streak: { lastWriteDay: key, days: 1, best: 1 }, counted: true };
  const gap = dayNumber(key) - dayNumber(old.lastWriteDay);
  if (gap <= 0) return { streak: old, counted: false };
  const days = gap === 1 ? old.days + 1 : 1;
  return { streak: { lastWriteDay: key, days, best: Math.max(old.best, days) }, counted: true };
}

// What to show today. A streak whose last letter was yesterday is still
// alive; older than that, it has ended and today starts a new one. Copy
// stays gentle either way — no guilt, no countdown pressure.
export function streakView(prev, key = dayKey()) {
  const s = cleanStreak(prev);
  if (!s) return { days: 0, best: 0, todayDone: false, alive: false, line: "Write today to start a streak." };
  const gap = dayNumber(key) - dayNumber(s.lastWriteDay);
  if (gap <= 0) return { days: s.days, best: s.best, todayDone: true, alive: true,
    line: s.days === 1 ? "Day 1 — your streak has started." : `${s.days}-day streak. Today's letter is in.` };
  if (gap === 1) return { days: s.days, best: s.best, todayDone: false, alive: true,
    line: s.days === 1 ? "You wrote yesterday. One letter today makes it two." : `${s.days}-day streak — one letter today keeps it going.` };
  return { days: 0, best: s.best, todayDone: false, alive: false,
    line: s.best > 1 ? `Your best streak is ${s.best} days. Today can start a new one.` : "Write today to start a streak." };
}
