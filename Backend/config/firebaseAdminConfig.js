// // config/firebaseAdminConfig.js
// import admin from "firebase-admin";
// import fs from "fs";
// import path from "path";

// const serviceAccountPath = path.join(process.cwd(), "firebase-service-account.json");

// if (!fs.existsSync(serviceAccountPath)) {
//   throw new Error("❌ firebaseServiceAccountKey.json file not found in project root!");
// }

// const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, "utf8"));

// admin.initializeApp({
//   credential: admin.credential.cert(serviceAccount),
// });

// export default admin;



// config/firebaseAdminConfig.js
import admin from "firebase-admin";
import fs from "fs";
import path from "path";

const serviceAccountPath = path.join(process.cwd(), "firebase-service-account.json");

if (!fs.existsSync(serviceAccountPath)) {
  throw new Error("❌ firebase-service-account.json file not found in project root!");
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, "utf8"));

// ✅ Initialize only if no app exists
const firebaseApp = admin.apps.length
  ? admin.app()
  : admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });

export default firebaseApp;
