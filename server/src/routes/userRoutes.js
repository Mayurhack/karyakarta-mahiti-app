import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { getAuth, getDb } from '../config/firebaseAdmin.js';
import {
  listDemoUsers,
  createDemoUser,
  updateDemoUserRole,
  updateDemoUserPassword
} from '../services/demoStore.js';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/', async (req, res) => {
  try {
    if (req.authMode === 'demo') {
      return res.json({ users: listDemoUsers() });
    }

    const db = getDb();
    const snapshot = await db
      .collection('users')
      .orderBy('createdAt', 'desc')
      .get();

    const users = snapshot.docs.map((doc) => ({
      uid: doc.id,
      ...doc.data()
    }));

    return res.json({ users });
  } catch (err) {
    console.error('Error listing users:', err);
    return res.status(500).json({
      error: 'યુઝર લિસ્ટ લોડ કરવામાં ભૂલ આવી.'
    });
  }
});

router.post('/', async (req, res) => {
  try {
    const { email, password, name, role } = req.body || {};
    const cleanEmail = typeof email === 'string' ? email.trim() : '';
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const assignedRole = role === 'admin' ? 'admin' : 'user';

    if (!cleanEmail || !password || password.length < 6) {
      return res.status(400).json({
        error: 'માન્ય ઇમેઇલ અને ઓછામાં ઓછા ૬ અક્ષરનો પાસવર્ડ આપો.'
      });
    }

    if (req.authMode === 'demo') {
      const user = createDemoUser({
        email: cleanEmail,
        password,
        name: cleanName,
        role: assignedRole
      });
      return res.status(201).json({ user });
    }

    const auth = getAuth();
    const db = getDb();

    const userRecord = await auth.createUser({
      email: cleanEmail,
      password,
      displayName: cleanName || cleanEmail
    });

    await auth.setCustomUserClaims(userRecord.uid, {
      role: assignedRole,
      admin: assignedRole === 'admin'
    });

    const userProfile = {
      uid: userRecord.uid,
      email: cleanEmail,
      name: cleanName || cleanEmail,
      role: assignedRole,
      createdAt: new Date().toISOString()
    };

    await db.collection('users').doc(userRecord.uid).set(userProfile);
    return res.status(201).json({ user: userProfile });
  } catch (err) {
    console.error('Error creating user:', err);
    if (err.code === 'auth/email-already-exists' || err.status === 409) {
      return res.status(409).json({
        error: 'આ ઇમેઇલ પહેલેથી જ નોંધાયેલ છે.'
      });
    }
    return res.status(500).json({
      error: err.message || 'નવો યુઝર બનાવવામાં ભૂલ આવી.'
    });
  }
});

router.patch('/:uid/password', async (req, res) => {
  try {
    const { uid } = req.params;
    const password = req.body?.password;

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    if (req.authMode === 'demo') {
      const updated = updateDemoUserPassword(uid, password);
      if (!updated) {
        return res.status(404).json({ error: 'Normal user not found.' });
      }
      return res.json({ user: updated });
    }

    const db = getDb();
    const userRef = db.collection('users').doc(uid);
    const userSnap = await userRef.get();
    if (!userSnap.exists) {
      return res.status(404).json({ error: 'Normal user not found.' });
    }
    if (userSnap.data().role !== 'user') {
      return res.status(403).json({ error: 'Passwords can only be reset for normal users.' });
    }

    const auth = getAuth();
    await auth.updateUser(uid, { password });
    await auth.revokeRefreshTokens(uid);

    return res.json({ user: { uid, email: userSnap.data().email } });
  } catch (err) {
    console.error('Error resetting user password:', err);
    return res.status(500).json({ error: 'Failed to reset user password.' });
  }
});

router.patch('/:uid', async (req, res) => {
  try {
    const { uid } = req.params;
    const role = req.body?.role === 'admin' ? 'admin' : 'user';

    if (uid === req.user.uid && role !== 'admin') {
      return res.status(400).json({
        error: 'તમે તમારી પોતાની એડમિન ભૂમિકા બદલી શકતા નથી.'
      });
    }

    if (req.authMode === 'demo') {
      const updated = updateDemoUserRole(uid, role);
      if (!updated) {
        return res.status(404).json({ error: 'યુઝર મળ્યો નથી.' });
      }
      return res.json({ user: updated });
    }

    const auth = getAuth();
    const db = getDb();

    await auth.setCustomUserClaims(uid, {
      role,
      admin: role === 'admin'
    });

    const userRef = db.collection('users').doc(uid);
    const snap = await userRef.get();
    if (!snap.exists) {
      return res.status(404).json({ error: 'યુઝર મળ્યો નથી.' });
    }

    await userRef.update({ role });
    const updatedSnap = await userRef.get();
    return res.json({ user: { uid: updatedSnap.id, ...updatedSnap.data() } });
  } catch (err) {
    console.error('Error updating user role:', err);
    return res.status(500).json({
      error: 'યુઝર ભૂમિકા અપડેટ કરવામાં ભૂલ આવી.'
    });
  }
});

export default router;
