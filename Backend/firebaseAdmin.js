// firebaseAdmin.js
import admin from "firebase-admin";
import fs from "fs";
import path from "path";

// Read the service account key JSON
const serviceAccountPath = path.resolve("./firebase-service-account.json");
const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, "utf-8"));

// Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

export default admin;
