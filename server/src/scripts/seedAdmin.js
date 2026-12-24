import 'dotenv/config';
import {
  initFirebaseAdmin,
  getAuth,
  getDb,
  isFirebaseConfigured
} from '../config/firebaseAdmin.js';

const { configured, error } = initFirebaseAdmin();
if (!configured || !isFirebaseConfigured()) {
  console.error('Firebase Admin is not configured:', error);
  process.exit(1);
}

const email = process.env.SEED_ADMIN_EMAIL?.trim() || process.argv[2];
const password = process.env.SEED_ADMIN_PASSWORD || process.argv[3];
const roleValue = process.env.SEED_ADMIN_ROLE || process.argv[4];
const role = roleValue === 'user' ? 'user' : 'admin';
const name = process.argv[5] || (role === 'admin' ? 'મુખ્ય એડમિન' : 'સામાન્ય યુઝર');

if (!email || !password) {
  console.log('Usage: node src/scripts/seedAdmin.js <email> <password> [admin|user] [name]');
  process.exit(1);
}

async function run() {
  const auth = getAuth();
  const db = getDb();

  let userRecord;
  try {
    userRecord = await auth.getUserByEmail(email);
    console.log(`User ${email} already exists (${userRecord.uid}). Updating role to ${role}...`);
  } catch {
    userRecord = await auth.createUser({
      email,
      password,
      displayName: name
    });
    console.log(`Created user ${email} (${userRecord.uid}).`);
  }

  await auth.updateUser(userRecord.uid, { password, displayName: name });

  await auth.setCustomUserClaims(userRecord.uid, {
    role,
    admin: role === 'admin'
  });

  await db.collection('users').doc(userRecord.uid).set(
    {
      uid: userRecord.uid,
      email,
      name,
      role,
      createdAt: new Date().toISOString()
    },
    { merge: true }
  );

  console.log(`Successfully configured ${email} as ${role}.`);
}

run().catch((err) => {
  console.error('Failed to seed user:', err);
  process.exit(1);
});
