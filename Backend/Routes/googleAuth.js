// backend/routes/googleAuth.js  (ESM)
import express from 'express';
import admin from 'firebase-admin';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

// Import your Mongoose models for Google sign-in users
import GooglemailTeacher from '../models/googlemailteacher.js';
import GooglemailStudent from '../models/googlemailstudent.js';

const router = express.Router();

// __dirname in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// load service account JSON (adjust relative path if needed)
async function loadServiceAccount() {
  const full = path.join(__dirname, '..', 'firebase-service-account.json');
  const raw = await fs.readFile(full, 'utf8');
  return JSON.parse(raw);
}

let firebaseInitPromise = null;
async function ensureFirebaseInit() {
  // if already initialized return
  if (admin.apps && admin.apps.length) return;
  if (!firebaseInitPromise) {
    firebaseInitPromise = (async () => {
      const sa = await loadServiceAccount();
      admin.initializeApp({
        credential: admin.credential.cert(sa),
      });
      console.log('firebase-admin initialized');
    })();
  }
  return firebaseInitPromise;
}

// Middleware: verify Firebase ID token from Authorization header or body.idToken
async function verifyFirebaseIdToken(req, res, next) {
  try {
    await ensureFirebaseInit();

    const authHeader = req.headers.authorization || '';
    let idToken = null;
    if (authHeader.startsWith('Bearer ')) {
      idToken = authHeader.split('Bearer ')[1];
    } else if (req.body && (req.body.idToken || req.body.token)) {
      idToken = req.body.idToken || req.body.token;
    }

    if (!idToken) {
      return res.status(401).json({ error: 'No ID token provided' });
    }

    const decoded = await admin.auth().verifyIdToken(idToken);
    req.firebaseUser = decoded;
    next();
  } catch (err) {
    console.error('verifyFirebaseIdToken error:', err);
    return res.status(401).json({ error: 'Invalid or expired ID token', details: err.message });
  }
}

// Handler that upserts user and returns JSON
async function handleGoogleRole(req, res) {
  try {
    const firebaseUser = req.firebaseUser;
    const { role } = req.body; // expected: 'student' or 'teacher'
    if (!role) return res.status(400).json({ error: 'Role is required in body' });

    const uid = firebaseUser.uid;
    const email = firebaseUser.email || '';
    const name = firebaseUser.name || firebaseUser.displayName || '';
    const photoURL = firebaseUser.picture || firebaseUser.photoURL || null;
    const provider = (firebaseUser.firebase && firebaseUser.firebase.sign_in_provider) || 'google.com';

    const update = {
      email,
      name,
      photoURL,
      provider,
      role,
      lastSeen: new Date(),
      firebaseUid: uid
    };

    const options = { upsert: true, new: true, setDefaultsOnInsert: true };

    let user;
    if (role === 'teacher') {
      // upsert into teacher google model
      user = await GooglemailTeacher.findOneAndUpdate(
        { googleId: uid },
        { ...update, googleId: uid },
        options
      );
    } else if (role === 'student') {
      user = await GooglemailStudent.findOneAndUpdate(
        { googleId: uid },
        { ...update, googleId: uid },
        options
      );
    } else {
      // fallback to returning role saved into teacher model
      user = await GooglemailTeacher.findOneAndUpdate(
        { googleId: uid },
        { ...update, googleId: uid },
        options
      );
    }

    return res.json({ ok: true, user });
  } catch (err) {
    console.error('Error handling google role:', err);
    return res.status(500).json({ error: 'Server error', details: err.message });
  }
}

// endpoints expected by the frontend
router.post('/google/teacher', verifyFirebaseIdToken, handleGoogleRole);
router.post('/google/student', verifyFirebaseIdToken, handleGoogleRole);
router.post('/google', verifyFirebaseIdToken, handleGoogleRole);

export default router;
