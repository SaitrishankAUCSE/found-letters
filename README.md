# Found Letters

Find people by what they write. Next.js 14 + Postgres, with accounts, anonymous letters, a matching sky, reply threads, and "keep each other" reveals.

## See it instantly (no database)
`npm install` then `npm run dev:demo`, and open http://localhost:3000. Demo mode uses a built-in fake backend, so everything works exactly like the preview: log in with demo@demo.com / demo1234 (also the admin) or sign up. Data resets when you reload the page.

## Use Firebase instead of Postgres (free plan, no server)
The interface is identical. Only the backend changes: Firebase Auth for accounts and Firestore for letters. Security is enforced by `firestore.rules`.
1. In the Firebase console create a project, add a **Web app**, and copy its config into `.env.local` (see `.env.example`: the four `NEXT_PUBLIC_FIREBASE_*` values).
2. Build > Authentication > Sign-in method: turn on **Email/Password**.
3. Build > Firestore Database > Create database (production mode).
4. `npm install -g firebase-tools`, then `firebase login` and `firebase use --add` (pick your project).
5. `firebase deploy --only firestore` (publishes the rules and the two indexes).
6. `npm install`, then `npm run dev:firebase` and open http://localhost:3000. Sign up with your own email.
7. Make yourself admin and add starter letters: in Project settings > Service accounts, generate a private key, save it as `serviceAccount.json` (never commit it), then run
   `GOOGLE_APPLICATION_CREDENTIALS=serviceAccount.json FIREBASE_PROJECT_ID=your-project ADMIN_EMAIL=you@example.com npm run firebase:setup`
   (Windows PowerShell: set the three variables with `$env:NAME="value"` first.) Or create the admin by hand: Firestore > start collection `admins` > document ID = your user UID (from the Authentication tab).
8. Put it online: `npm run build:firebase` then `firebase deploy --only hosting`. Your site appears at https://your-project.web.app.

What Firebase enforces and what it doesn't: the rules guarantee who can read and write what (only the two people in a thread can read it, pen names stay hidden until both press Keep, only admins moderate). The limits of 3 letters a day, 3 messages each, and the link and rude-word filter run in the browser, so a determined person could bypass them. To harden them, add Cloud Functions (needs the Blaze plan). Anonymous letters still carry the author's anonymous Firebase ID in the database.

## Run it locally with a real database (Postgres edition)
1. Create a free Postgres database (Neon, Supabase or Railway) and copy its connection string.
2. `cp .env.example .env.local`, then set `DATABASE_URL` and `AUTH_SECRET` (`openssl rand -base64 32`).
3. `npm install`
4. `export DATABASE_URL=...` then `npm run db:init` (creates tables and six starter letters).
5. `npm run dev` and open http://localhost:3000

## Put it on the internet (Vercel)
1. Push this folder to a GitHub repo.
2. Import the repo on vercel.com.
3. Add `DATABASE_URL` and `AUTH_SECRET` under Environment Variables, then deploy.
4. Add your own domain under Settings > Domains.

## How it works
- Letters are anonymous. Pen names show only after both people press "Keep each other".
- Each thread allows 3 messages per person until kept. Three reports hide a letter. Three letters per day per user.
- The sky glows for letters that match your moods and words, computed in `app/api/letters/route.js`.

## Before a big public launch
Add email verification and password reset, an admin page for reports, and rate limiting that works across servers (the login limiter is in memory). Add a privacy policy and terms.
