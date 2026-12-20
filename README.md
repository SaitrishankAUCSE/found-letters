# Found Letters

Find people by what they write. Anonymous letters float in an animated sky. Catch one, reply, and if you both choose to keep each other, pen names are revealed.

Features: sky board with gold letters, Post Office daily games and Stamps, Profile page, Settings (icon, reset password, comfort options, export, log out, delete account), responsive desktop navbar and mobile bottom dock, and a creative footer.

## See it instantly (no setup)
`npm install` then `npm run dev:demo`, open http://localhost:3000. Log in with demo@demo.com / demo1234 or sign up.

## Real database: Postgres
1. Create a free Postgres database (Neon, Supabase, Railway).
2. Copy `.env.example` to `.env.local`, set `DATABASE_URL` and `AUTH_SECRET` (`openssl rand -base64 32`).
3. `npm install`, then `npm run db:init` (creates tables and starter letters; safe to run again).
4. `npm run dev`, open http://localhost:3000.
5. Deploy on Vercel: push to GitHub, import the repo, add the same environment variables, deploy.

## Real database: Firebase (free plan)
1. Firebase console: create a project, add a Web app, enable Authentication > Email/Password, create a Firestore database.
2. Put the four `NEXT_PUBLIC_FIREBASE_*` values from the web app config into `.env.local`.
3. `npm install -g firebase-tools`, `firebase login`, `firebase use --add`, then `firebase deploy --only firestore`.
4. `npm run dev:firebase`, open http://localhost:3000.
5. Optional starter letters: set `GOOGLE_APPLICATION_CREDENTIALS` (service-account JSON) and `FIREBASE_PROJECT_ID`, then `npm run firebase:setup`.
6. Put it online: `npm run build:firebase`, then `firebase deploy --only hosting`.

Security model (Firebase edition): letters and thread messages carry a private random anonymous id, never the account id. Stamps, Gold Stamps, the daily Stamp games and the 1-friend-request-per-day limit are enforced by `firestore.rules` using server timestamps. Still client-side only: the 3-letters-per-day limit and the 3-messages-per-person thread limit (the Postgres edition enforces everything on the server). See `LAUNCH.md` before going public.

## Before a public launch
Follow `LAUNCH.md`. Set `NEXT_PUBLIC_CONTACT_EMAIL` so Privacy, Terms and How it works show a contact address.
