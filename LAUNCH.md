# Found Letters: launch runbook

Do these in order. Each step says how to check it worked. Stop and fix if a check fails.

## 0. Before you deploy anything
- [ ] Copy `firestore.rules` and run a test in the **Firebase Rules Playground** (Console → Firestore → Rules → Rules playground) or, better, a staging Firebase project. The rules were written and reviewed but have **not** been run against the emulator.
- [ ] Decide your contact address and set `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel (Production). Without it, no contact line is shown.
- [ ] In Vercel set `APP_URL=https://found-letters-sky.vercel.app` (or your real domain) so the sitemap, canonical link and social card use the right address.

## 1. Deploy the rules (this order matters)
```powershell
npx firebase-tools deploy --only firestore --project found-letters-2026
```
The old site code and the new rules are incompatible, so do steps 1 to 3 back to back.

## 2. Migrate existing data (once)
Needs a service account key (Firebase Console → Project settings → Service accounts → Generate key). Keep the file out of git.
```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="serviceAccount.json"; $env:FIREBASE_PROJECT_ID="found-letters-2026"
node scripts/migrate-aid.mjs --dry     # read the output first
node scripts/migrate-aid.mjs           # then for real
```
Check: in Firestore, `letters/BOXMSkTmPq5Aivl1GMLm` has a 32-character `author`, and the three users each have an `aid` field. (If you would rather not migrate, just delete that one letter in the console.)

## 3. Deploy the site
```powershell
git add -A; git reset -- preview/dist; git commit -m "Launch hardening: anonymous ids, rules-enforced economy, polish"; git push
npx vercel --prod --yes
npx vercel alias set <deploy-url> found-letters-sky.vercel.app
```
Env on Vercel (Production, then redeploy — `NEXT_PUBLIC_*` is baked in at build): `NEXT_PUBLIC_BACKEND=firebase`, `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`, `APP_URL=https://found-letters-sky.vercel.app`, optional `NEXT_PUBLIC_CONTACT_EMAIL`. No `DATABASE_URL`/`AUTH_SECRET` (Postgres edition only). If any Firebase value is missing the site now says so by name instead of failing auth generically.

## 4. Open the site to the public
- [ ] Vercel → Project → Settings → Deployment Protection → turn **off** for Production.
- [ ] Firebase Console → Authentication → Sign-in method → Email/Password: **enabled**.
- [ ] Firebase Console → Authentication → Settings → Authorized domains: `found-letters-sky.vercel.app` listed (plus `localhost` for local dev).
- [ ] Firebase Console → Firestore → Rules + Indexes match this repo (step 1 deploys both; indexes: letters claimer+removed+createdAt, letters author+createdAt).
- [ ] Optional: Authentication → Templates → customize action URL = `https://found-letters-sky.vercel.app/verify` (handles verify + reset by `mode`).
- [ ] Check email delivery: sign up with a new address and confirm the verification mail arrives (check spam). Firebase's default sender works but is often filtered; set a custom sender domain in Authentication → Templates when you can.

## 5. Smoke test with two accounts (10 minutes, in two browsers)
1. Sign up A and B. Both land on /sky.
2. A writes a letter. B sees it in the sky. A's own letter shows "yours".
3. B catches it and replies. A sees the reply in My people. Neither sees the other's pen name.
4. In DevTools as B, run a Firestore query on the letter: `author` is a 32-character hex string, not a uid. (This is the anonymity fix.)
5. A and B go back and forth, both press Keep each other. Pen names appear.
6. A searches B's pen name in Friends, sends a request. B accepts. A tries a second request the same day: refused.
7. A and B chat. A removes B. B can no longer open the chat or see the old messages.
8. Post Office: play a game, earn Stamps; replaying the same game today is refused. Gold letter: 100 Stamps needed.
9. Settings → Delete account on a throwaway user with a claimed letter: it should succeed.

If step 6 or 7 fails with "Something went wrong", open the browser console. A `permission-denied` means a rule rejected the request; tell me which action and I will fix the rule.

## 6. After launch
- Watch Firebase Console → Usage. The free (Spark) plan has 50k reads/day. The rules add a few lookups per write, so keep an eye on it in week one.
- Check reported letters (`reportCount` field) in the console; three reports hide a letter automatically.
- Known limits: the 3-letters-per-day and 3-messages-per-person limits are still enforced only in the browser (a determined user can bypass them). The stamp games can be claimed without playing, capped at 14 Stamps a day. Fixing these properly needs Cloud Functions (Blaze plan) or the Postgres edition.
