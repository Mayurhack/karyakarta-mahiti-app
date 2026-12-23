import admin from 'firebase-admin';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, '..', '..');

let firebaseInitialized = false;
let initError = null;

export function initFirebaseAdmin() {
  if (firebaseInitialized || admin.apps.length > 0) {
    firebaseInitialized = true;
    return { configured: true, error: null };
  }

  try {
    const jsonEnv = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
    const pathEnv = process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim();
    const projectId = process.env.FIREBASE_PROJECT_ID?.trim();

    if (jsonEnv) {
      const credential = JSON.parse(jsonEnv);
      admin.initializeApp({
        credential: admin.credential.cert(credential)
      });
      firebaseInitialized = true;
      initError = null;
      return { configured: true, error: null };
    }

    if (pathEnv) {
      const resolvedPath = path.isAbsolute(pathEnv)
        ? pathEnv
        : path.resolve(serverRoot, pathEnv);

      if (fs.existsSync(resolvedPath)) {
        const raw = fs.readFileSync(resolvedPath, 'utf8');
        const credential = JSON.parse(raw);
        admin.initializeApp({
          credential: admin.credential.cert(credential)
        });
        firebaseInitialized = true;
        initError = null;
        return { configured: true, error: null };
      }
    }

    if (projectId) {
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
        projectId
      });
      firebaseInitialized = true;
      initError = null;
      return { configured: true, error: null };
    }

    initError =
      'Firebase service account credentials not found. Set FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_SERVICE_ACCOUNT_JSON.';
    return { configured: false, error: initError };
  } catch (err) {
    initError = err.message || 'Failed to initialize Firebase Admin SDK.';
    return { configured: false, error: initError };
  }
}

export function isFirebaseConfigured() {
  return firebaseInitialized && admin.apps.length > 0;
}

export function getFirebaseInitError() {
  return initError;
}

export function getDb() {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase Firestore is not configured.');
  }
  return admin.firestore();
}

export function getAuth() {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase Auth is not configured.');
  }
  return admin.auth();
}

export default admin;
