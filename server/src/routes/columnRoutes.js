import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { getDb } from '../config/firebaseAdmin.js';
import { DEFAULT_COLUMNS } from '../constants/memberOptions.js';
import { validateAndNormalizeColumn } from '../utils/validateColumn.js';
import {
  listDemoColumns,
  createDemoColumn,
  updateDemoColumn,
  deleteDemoColumn,
  restoreDemoDefaultColumns
} from '../services/demoStore.js';

const router = Router();
const COLLECTION = 'columns';
const CONFIG_DOC_PATH = ['settings', 'columnConfig'];

router.use(authenticate);

export async function getActiveColumns(req) {
  if (req.authMode === 'demo') {
    return listDemoColumns();
  }

  const db = getDb();
  const configRef = db.collection(CONFIG_DOC_PATH[0]).doc(CONFIG_DOC_PATH[1]);
  const configSnap = await configRef.get();

  if (!configSnap.exists) {
    const batch = db.batch();
    for (const def of DEFAULT_COLUMNS) {
      batch.set(db.collection(COLLECTION).doc(def.id), { ...def });
    }
    // Also migrate any legacy customColumns if present
    const legacySnap = await db.collection('customColumns').get();
    legacySnap.docs.forEach((d, idx) => {
      batch.set(db.collection(COLLECTION).doc(d.id), {
        ...d.data(),
        isBuiltin: false,
        order: DEFAULT_COLUMNS.length + idx + 1
      });
    });
    batch.set(configRef, { seededDefaults: true, updatedAt: new Date().toISOString() });
    await batch.commit();
  }

  const snapshot = await db.collection(COLLECTION).orderBy('order', 'asc').get();
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data()
  }));
}

// Admin & Normal User: List all active columns
router.get('/', async (req, res) => {
  try {
    const columns = await getActiveColumns(req);
    return res.json({ columns });
  } catch (err) {
    console.error('Error listing columns:', err);
    return res.status(500).json({
      error: 'કોલમ લોડ કરવામાં ભૂલ આવી.'
    });
  }
});

// Admin ONLY: Create new column
router.post('/', requireAdmin, async (req, res) => {
  try {
    const { valid, errors, data } = validateAndNormalizeColumn(req.body);
    if (!valid) {
      return res.status(400).json({
        error: 'કૃપા કરીને કોલમની વિગત યોગ્ય રીતે ભરો.',
        fields: errors
      });
    }

    if (req.authMode === 'demo') {
      const column = createDemoColumn(data, req.user.email);
      return res.status(201).json({ column });
    }

    const db = getDb();
    const current = await getActiveColumns(req);
    const maxOrder = current.reduce((acc, c) => Math.max(acc, c.order ?? 0), 0);

    const now = new Date().toISOString();
    const payload = {
      ...data,
      isBuiltin: false,
      order: maxOrder + 1,
      createdAt: now,
      updatedAt: now,
      createdBy: req.user.email
    };

    const docRef = await db.collection(COLLECTION).add(payload);
    return res.status(201).json({
      column: {
        id: docRef.id,
        ...payload
      }
    });
  } catch (err) {
    console.error('Error creating column:', err);
    return res.status(500).json({
      error: 'નવી કોલમ બનાવવામાં ભૂલ આવી.'
    });
  }
});

// Admin ONLY: Restore any removed default columns
router.post('/restore-defaults', requireAdmin, async (req, res) => {
  try {
    if (req.authMode === 'demo') {
      const columns = restoreDemoDefaultColumns();
      return res.json({ columns });
    }

    const db = getDb();
    const current = await getActiveColumns(req);
    const existingIds = new Set(current.map((c) => c.id));
    const batch = db.batch();
    let added = 0;
    for (const def of DEFAULT_COLUMNS) {
      if (!existingIds.has(def.id)) {
        batch.set(db.collection(COLLECTION).doc(def.id), { ...def });
        added += 1;
      }
    }
    if (added > 0) {
      await batch.commit();
    }
    const columns = await getActiveColumns(req);
    return res.json({ columns });
  } catch (err) {
    console.error('Error restoring default columns:', err);
    return res.status(500).json({
      error: 'ડિફોલ્ટ કોલમ્સ પાછી લાવવામાં ભૂલ આવી.'
    });
  }
});

// Admin ONLY: Update any column
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { valid, errors, data } = validateAndNormalizeColumn(req.body);
    if (!valid) {
      return res.status(400).json({
        error: 'કૃપા કરીને કોલમની વિગત યોગ્ય રીતે ભરો.',
        fields: errors
      });
    }

    if (req.authMode === 'demo') {
      const updated = updateDemoColumn(id, data);
      if (!updated) {
        return res.status(404).json({ error: 'કોલમ મળી નથી.' });
      }
      return res.json({ column: updated });
    }

    const db = getDb();
    await getActiveColumns(req);
    const docRef = db.collection(COLLECTION).doc(id);
    const existing = await docRef.get();
    if (!existing.exists) {
      return res.status(404).json({ error: 'કોલમ મળી નથી.' });
    }

    const updatePayload = {
      ...data,
      updatedAt: new Date().toISOString()
    };

    await docRef.update(updatePayload);
    const updatedSnap = await docRef.get();
    return res.json({
      column: {
        id: updatedSnap.id,
        ...updatedSnap.data()
      }
    });
  } catch (err) {
    console.error('Error updating column:', err);
    return res.status(500).json({
      error: 'કોલમ અપડેટ કરવામાં ભૂલ આવી.'
    });
  }
});

// Admin ONLY: Delete any column (built-in or custom)
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    if (req.authMode === 'demo') {
      const deleted = deleteDemoColumn(id);
      if (!deleted) {
        return res.status(404).json({ error: 'કોલમ મળી નથી.' });
      }
      return res.json({ deleted: true, id });
    }

    const db = getDb();
    await getActiveColumns(req);
    const docRef = db.collection(COLLECTION).doc(id);
    const existing = await docRef.get();
    if (!existing.exists) {
      return res.status(404).json({ error: 'કોલમ મળી નથી.' });
    }

    await docRef.delete();
    return res.json({ deleted: true, id });
  } catch (err) {
    console.error('Error deleting column:', err);
    return res.status(500).json({
      error: 'કોલમ ડિલીટ કરવામાં ભૂલ આવી.'
    });
  }
});

export default router;
