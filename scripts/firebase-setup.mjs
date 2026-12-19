// One-time setup with the Firebase Admin SDK:
//  - adds six starter letters if the sky is empty
//  - makes ADMIN_EMAIL (an account that already signed up) an admin
// Run: GOOGLE_APPLICATION_CREDENTIALS=serviceAccount.json FIREBASE_PROJECT_ID=your-id ADMIN_EMAIL=you@example.com npm run firebase:setup
import admin from "firebase-admin";
admin.initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID });
const db = admin.firestore();
const has = await db.collection("letters").where("evergreen", "==", true).limit(1).get();
if (has.empty) {
  const seeds = [["kind", "I found a single red glove on the bridge. I hope whoever lost it has the other one."],
    ["random", "To the person in seat 14C on the night train: you left a book with the last page folded. I finished it. It was good."],
    ["funny", "Your neighbor's cat is not lost. It has simply chosen you."], ["advice", "If you're reading this on a Monday, you're doing better than you think."],
    ["funny", "I bought two mangoes today and ate one on the way home. No regrets."], ["lonely", "It's quiet tonight. If you're up late too, hello from the other side of the screen."]];
  for (const [tag, body] of seeds) await db.collection("letters").add({ author: "wallkeeper", body, tag, createdAt: Date.now(), claimer: null, keepA: false, keepC: false, removed: false, evergreen: true, reportCount: 0 });
  console.log("Added starter letters.");
}
if (process.env.ADMIN_EMAIL) {
  try { const u = await admin.auth().getUserByEmail(process.env.ADMIN_EMAIL.trim()); await db.doc(`admins/${u.uid}`).set({ email: u.email }); console.log("Admin set:", u.email); }
  catch { console.log("Admin not set. Sign up with that email on the site first, then run this again."); }
}
