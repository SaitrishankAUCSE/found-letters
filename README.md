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

Firebase limits: Stamp counts and daily limits are checked in the browser, so they can be bypassed. The Postgres edition checks them on the server. Firestore rules still contain an unused `admins` check from an earlier version; it has no effect because no admin pages exist.

## Before a public launch
Have the Privacy and Terms pages reviewed and add a contact email. Move the login rate limiter to a shared store (Postgres edition). Add email delivery (Resend) for verification and password reset.
