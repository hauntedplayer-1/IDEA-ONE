const admin = require("firebase-admin");

function getFirebaseAdmin() {
  if (admin.apps.length) return admin.app();

  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!serviceAccount) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT is not configured");
  }

  let credentials;
  try {
    credentials = JSON.parse(serviceAccount);
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT must be valid JSON");
  }

  return admin.initializeApp({ credential: admin.credential.cert(credentials) });
}

module.exports = getFirebaseAdmin;
