import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DEFAULT_COLUMNS } from '../constants/memberOptions.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.resolve(__dirname, '..', '..', 'data');
const dbFile = path.join(dataDir, 'demo-db.json');

const DEFAULT_DEMO_DATA = {
  users: [
    {
      uid: 'demo-admin-1',
      email: 'admin@sangh.local',
      password: 'Admin@123',
      name: 'મુખ્ય એડમિન',
      role: 'admin',
      createdAt: '2026-01-01T00:00:00.000Z'
    },
    {
      uid: 'demo-user-1',
      email: 'user@sangh.local',
      password: 'User@123',
      name: 'સામાન્ય કાર્યકર્તા',
      role: 'user',
      createdAt: '2026-01-01T00:00:00.000Z'
    }
  ],
  members: [
    {
      id: 'demo-m-1',
      name: 'રાજેશભાઈ પટેલ',
      address: '૧૨, સરદાર સોસાયટી, મણિનગર',
      studyOrWork: 'એન્જિનિયર (ખાનગી કંપની)',
      phone: '9876543210',
      javabdari: 'શાખા કાર્યવાહ',
      vargShikshit: 'પ્રાથમિક વર્ગ',
      ganvesh: 'પૂર્ણ',
      shakhaMilan: 'સરદાર પ્રભાત શાખા',
      vasti: 'દક્ષિણ વસ્તી',
      nagar: 'મણિનગર',
      janamDinank: '1994-05-14',
      bloodGroup: 'B+',
      createdAt: '2026-01-10T09:00:00.000Z',
      updatedAt: '2026-01-10T09:00:00.000Z',
      createdBy: 'admin@sangh.local',
      updatedBy: 'admin@sangh.local'
    },
    {
      id: 'demo-m-2',
      name: 'મયુરભાઈ શાહ',
      address: '૪૫, વિવેકાનંદ ફ્લેટ્સ, નવરંગપુરા',
      studyOrWork: 'B.Com (અભ્યાસ)',
      phone: '9825012345',
      javabdari: 'ગટ નાયક',
      vargShikshit: 'પ્રારંભિક વર્ગ',
      ganvesh: 'અપૂર્ણ',
      shakhaMilan: 'વિવેકાનંદ સાપ્તાહિક મિલન',
      vasti: 'મધ્ય વસ્તી',
      nagar: 'નવરંગપુરા',
      janamDinank: '2003-11-22',
      bloodGroup: 'O+',
      createdAt: '2026-01-12T10:30:00.000Z',
      updatedAt: '2026-01-12T10:30:00.000Z',
      createdBy: 'admin@sangh.local',
      updatedBy: 'admin@sangh.local'
    }
  ]
};

function ensureDbFile() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(dbFile)) {
    fs.writeFileSync(dbFile, JSON.stringify(DEFAULT_DEMO_DATA, null, 2), 'utf8');
  }
}

function readDb() {
  ensureDbFile();
  const parsed = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
  if (!Array.isArray(parsed.columns)) {
    const legacyCustom = Array.isArray(parsed.customColumns)
      ? parsed.customColumns.map((c, idx) => ({
          ...c,
          isBuiltin: false,
          order: DEFAULT_COLUMNS.length + idx + 1
        }))
      : [];
    parsed.columns = [...DEFAULT_COLUMNS.map((c) => ({ ...c })), ...legacyCustom];
    writeDb(parsed);
  }
  return parsed;
}

function writeDb(data) {
  ensureDbFile();
  fs.writeFileSync(dbFile, JSON.stringify(data, null, 2), 'utf8');
}

const demoTokens = new Map();

export function demoLogin(email, password) {
  const db = readDb();
  const user = db.users.find(
    (u) => u.email.toLowerCase() === String(email).trim().toLowerCase() && u.password === password
  );
  if (!user) return null;

  const token = `demo_${crypto.randomBytes(24).toString('hex')}`;
  demoTokens.set(token, {
    uid: user.uid,
    email: user.email,
    name: user.name,
    role: user.role
  });

  return {
    token,
    user: {
      uid: user.uid,
      email: user.email,
      name: user.name,
      role: user.role
    }
  };
}

export function verifyDemoToken(token) {
  const session = demoTokens.get(token);
  if (!session) return null;
  const db = readDb();
  const latestUser = db.users.find((u) => u.uid === session.uid);
  if (!latestUser) return null;
  return {
    uid: latestUser.uid,
    email: latestUser.email,
    name: latestUser.name,
    role: latestUser.role
  };
}

export function listDemoMembers() {
  const db = readDb();
  return [...db.members].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

export function createDemoMember(payload, actorEmail) {
  const db = readDb();
  const now = new Date().toISOString();
  const newMember = {
    id: `m_${crypto.randomUUID()}`,
    ...payload,
    createdAt: now,
    updatedAt: now,
    createdBy: actorEmail,
    updatedBy: actorEmail
  };
  db.members.unshift(newMember);
  writeDb(db);
  return newMember;
}

export function updateDemoMember(id, payload, actorEmail) {
  const db = readDb();
  const index = db.members.findIndex((m) => m.id === id);
  if (index === -1) return null;
  const updated = {
    ...db.members[index],
    ...payload,
    id,
    updatedAt: new Date().toISOString(),
    updatedBy: actorEmail
  };
  db.members[index] = updated;
  writeDb(db);
  return updated;
}

export function deleteDemoMember(id) {
  const db = readDb();
  const exists = db.members.some((m) => m.id === id);
  if (!exists) return false;
  db.members = db.members.filter((m) => m.id !== id);
  writeDb(db);
  return true;
}

export function listDemoUsers() {
  const db = readDb();
  return db.users.map(({ password: _pw, ...safe }) => safe);
}

export function createDemoUser({ email, password, name, role }) {
  const db = readDb();
  const normalizedEmail = String(email).trim().toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    const error = new Error('આ ઇમેઇલ પહેલેથી જ નોંધાયેલ છે.');
    error.status = 409;
    throw error;
  }
  const user = {
    uid: `demo-user-${crypto.randomUUID()}`,
    email: normalizedEmail,
    password,
    name: name || normalizedEmail,
    role: role === 'admin' ? 'admin' : 'user',
    createdAt: new Date().toISOString()
  };
  db.users.push(user);
  writeDb(db);
  const { password: _pw, ...safe } = user;
  return safe;
}

export function updateDemoUserRole(uid, role) {
  const db = readDb();
  const user = db.users.find((u) => u.uid === uid);
  if (!user) return null;
  user.role = role === 'admin' ? 'admin' : 'user';
  writeDb(db);
  const { password: _pw, ...safe } = user;
  return safe;
}

export function updateDemoUserPassword(uid, password) {
  const db = readDb();
  const user = db.users.find((u) => u.uid === uid);
  if (!user || user.role !== 'user') return null;
  user.password = password;
  writeDb(db);
  const { password: _pw, ...safe } = user;
  return safe;
}

export function listDemoColumns() {
  const db = readDb();
  return [...db.columns].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export function createDemoColumn(payload, actorEmail) {
  const db = readDb();
  const now = new Date().toISOString();
  const maxOrder = db.columns.reduce((acc, c) => Math.max(acc, c.order ?? 0), 0);
  const column = {
    id: `col_${crypto.randomUUID().slice(0, 8)}`,
    isBuiltin: false,
    ...payload,
    order: maxOrder + 1,
    createdAt: now,
    updatedAt: now,
    createdBy: actorEmail
  };
  db.columns.push(column);
  writeDb(db);
  return column;
}

export function updateDemoColumn(id, payload) {
  const db = readDb();
  const idx = db.columns.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  const updated = {
    ...db.columns[idx],
    ...payload,
    id,
    isBuiltin: Boolean(db.columns[idx].isBuiltin),
    updatedAt: new Date().toISOString()
  };
  db.columns[idx] = updated;
  writeDb(db);
  return updated;
}

export function deleteDemoColumn(id) {
  const db = readDb();
  const exists = db.columns.some((c) => c.id === id);
  if (!exists) return false;
  db.columns = db.columns.filter((c) => c.id !== id);
  writeDb(db);
  return true;
}

export function restoreDemoDefaultColumns() {
  const db = readDb();
  const existingIds = new Set(db.columns.map((c) => c.id));
  const missingDefaults = DEFAULT_COLUMNS.filter((d) => !existingIds.has(d.id)).map(
    (d) => ({ ...d })
  );
  if (missingDefaults.length > 0) {
    db.columns = [...missingDefaults, ...db.columns].sort(
      (a, b) => (a.order ?? 0) - (b.order ?? 0)
    );
    writeDb(db);
  }
  return listDemoColumns();
}
