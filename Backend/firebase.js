import admin from "firebase-admin";
import fs from "fs";

let serviceAccount;

try {
  const filePath = "./firebase-service-account.json";

  if (fs.existsSync(filePath)) {
    serviceAccount = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } else if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
  } else {
    throw new Error("Firebase credentials not found");
  }

  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    console.log("✅ Firebase Admin initialized successfully (firebase.js)");
  }
} catch (err) {
  console.error("❌ Firebase Admin init error:", err.message);
}


export default admin;