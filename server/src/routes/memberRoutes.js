import { Router } from 'express';
import { authenticate, requireAdmin, isDemoModeEnabled } from '../middleware/auth.js';
import { getDb } from '../config/firebaseAdmin.js';
import { validateAndNormalizeMember } from '../utils/validateMember.js';
import {
  listDemoMembers,
  createDemoMember,
  updateDemoMember,
  deleteDemoMember,
  listDemoColumns
} from '../services/demoStore.js';
import { getActiveColumns } from './columnRoutes.js';
import { DEFAULT_COLUMNS } from '../constants/memberOptions.js';

const router = Router();
const COLLECTION = 'members';

function normalizePhoneNumber(value) {
  let digits = String(value ?? '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

async function hasDuplicatePhone(req, phone, ignoreId = null) {
  const target = normalizePhoneNumber(phone);
  const records =
    req.authMode === 'demo'
      ? listDemoMembers().map((member) => ({ id: member.id, phone: member.phone }))
      : (await getDb().collection(COLLECTION).select('phone').get()).docs.map((doc) => ({
          id: doc.id,
          phone: doc.data().phone
        }));

  return records.some(
    (record) => record.id !== ignoreId && normalizePhoneNumber(record.phone) === target
  );
}

function duplicatePhoneResponse(res) {
  return res.status(409).json({
    error: 'Phone number is already used by another member.',
    fields: { phone: 'Use a phone number that is not assigned to another member.' }
  });
}

async function getCustomColumns(req) {
  return getActiveColumns(req);
}

// Public home page data. All mutations remain behind authenticate below.
router.get('/public', async (_req, res) => {
  try {
    if (isDemoModeEnabled()) {
      return res.json({ members: listDemoMembers(), columns: listDemoColumns() });
    }

    const db = getDb();
    const [memberSnapshot, columnSnapshot] = await Promise.all([
      db.collection(COLLECTION).orderBy('updatedAt', 'desc').get(),
      db.collection('columns').orderBy('order', 'asc').get()
    ]);
    const members = memberSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    const columns = columnSnapshot.empty
      ? DEFAULT_COLUMNS
      : columnSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    return res.json({ members, columns });
  } catch (err) {
    console.error('Error listing public members:', err);
    return res.status(500).json({ error: 'Unable to load the public directory.' });
  }
});

router.use(authenticate);

// Admin & Normal User: List all members
router.get('/', async (req, res) => {
  try {
    if (req.authMode === 'demo') {
      const members = listDemoMembers();
      return res.json({ members });
    }

    const db = getDb();
    const snapshot = await db
      .collection(COLLECTION)
      .orderBy('updatedAt', 'desc')
      .get();

    const members = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data()
    }));

    return res.json({ members });
  } catch (err) {
    console.error('Error listing members:', err);
    return res.status(500).json({
      error: 'માહિતી લોડ કરવામાં ભૂલ આવી.'
    });
  }
});

// Admin & Normal User: Add new member
router.post('/', async (req, res) => {
  try {
    const customColumns = await getCustomColumns(req);
    const { valid, errors, data } = validateAndNormalizeMember(req.body, customColumns);
    if (!valid) {
      return res.status(400).json({
        error: 'કૃપા કરીને બધી માહિતી યોગ્ય રીતે ભરો.',
        fields: errors
      });
    }

    if (await hasDuplicatePhone(req, data.phone)) {
      return duplicatePhoneResponse(res);
    }

    if (req.authMode === 'demo') {
      const member = createDemoMember(data, req.user.email);
      return res.status(201).json({ member });
    }

    const db = getDb();
    const now = new Date().toISOString();
    const payload = {
      ...data,
      createdAt: now,
      updatedAt: now,
      createdBy: req.user.email,
      updatedBy: req.user.email
    };

    const docRef = await db.collection(COLLECTION).add(payload);
    return res.status(201).json({
      member: {
        id: docRef.id,
        ...payload
      }
    });
  } catch (err) {
    console.error('Error creating member:', err);
    return res.status(500).json({
      error: 'નવો રેકોર્ડ ઉમેરવામાં ભૂલ આવી.'
    });
  }
});

// Admin & Normal User: Edit and update existing member
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const customColumns = await getCustomColumns(req);
    const { valid, errors, data } = validateAndNormalizeMember(req.body, customColumns);
    if (!valid) {
      return res.status(400).json({
        error: 'કૃપા કરીને બધી માહિતી યોગ્ય રીતે ભરો.',
        fields: errors
      });
    }

    if (await hasDuplicatePhone(req, data.phone, id)) {
      return duplicatePhoneResponse(res);
    }

    if (req.authMode === 'demo') {
      const updated = updateDemoMember(id, data, req.user.email);
      if (!updated) {
        return res.status(404).json({ error: 'રેકોર્ડ મળ્યો નથી.' });
      }
      return res.json({ member: updated });
    }

    const db = getDb();
    const docRef = db.collection(COLLECTION).doc(id);
    const existing = await docRef.get();
    if (!existing.exists) {
      return res.status(404).json({ error: 'રેકોર્ડ મળ્યો નથી.' });
    }

    const updatePayload = {
      ...data,
      updatedAt: new Date().toISOString(),
      updatedBy: req.user.email
    };

    await docRef.update(updatePayload);
    const updatedSnap = await docRef.get();
    return res.json({
      member: {
        id: updatedSnap.id,
        ...updatedSnap.data()
      }
    });
  } catch (err) {
    console.error('Error updating member:', err);
    return res.status(500).json({
      error: 'માહિતી અપડેટ કરવામાં ભૂલ આવી.'
    });
  }
});

// Admin ONLY: Delete member
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    if (req.authMode === 'demo') {
      const deleted = deleteDemoMember(id);
      if (!deleted) {
        return res.status(404).json({ error: 'રેકોર્ડ મળ્યો નથી.' });
      }
      return res.json({ deleted: true, id });
    }

    const db = getDb();
    const docRef = db.collection(COLLECTION).doc(id);
    const existing = await docRef.get();
    if (!existing.exists) {
      return res.status(404).json({ error: 'રેકોર્ડ મળ્યો નથી.' });
    }

    await docRef.delete();
    return res.json({ deleted: true, id });
  } catch (err) {
    console.error('Error deleting member:', err);
    return res.status(500).json({
      error: 'રેકોર્ડ ડિલીટ કરવામાં ભૂલ આવી.'
    });
  }
});

export default router;
