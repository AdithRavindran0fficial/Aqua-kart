// Gives an existing Firebase user the "admin: true" custom claim.
// Run from the project folder:
//   node --env-file=.env.local scripts/set-admin.mjs admin@example.com

import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const email = process.argv[2];

if (!email) {
  console.log("Please provide the admin email address.");
  process.exit(1);
}

// This script runs outside Next.js, so it cannot import src/lib/firebase-admin.ts
const app = initializeApp({
  credential: cert({
    projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
    clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n"),
  }),
});

const auth = getAuth(app);

try {
  const user = await auth.getUserByEmail(email);

  // Keep any claims the user already has
  await auth.setCustomUserClaims(user.uid, {
    ...user.customClaims,
    admin: true,
  });

  console.log("Success! Admin claim added.");
  console.log("User UID: " + user.uid);
} catch (error) {
  console.log("Could not add the admin claim: " + error.message);
  process.exit(1);
}
