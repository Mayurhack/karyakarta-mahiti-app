import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  initFirebaseAdmin,
  isFirebaseConfigured,
  getFirebaseInitError
} from './config/firebaseAdmin.js';
import authRoutes from './routes/authRoutes.js';
import memberRoutes from './routes/memberRoutes.js';
import userRoutes from './routes/userRoutes.js';
import columnRoutes from './routes/columnRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistDir = path.resolve(__dirname, '..', '..', 'client', 'dist');

initFirebaseAdmin();

const app = express();
const PORT = Number(process.env.PORT) || 5055;
const CLIENT_ORIGIN =
  process.env.CLIENT_ORIGIN || `http://localhost:5173,http://localhost:${PORT}`;

app.use(
  cors({
    origin: CLIENT_ORIGIN.split(',').map((o) => o.trim()),
    credentials: true
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  const demoMode = process.env.DEMO_MODE === 'true';
  const firebaseConfigured = isFirebaseConfigured();
  res.json({
    ok: true,
    mode: demoMode ? 'demo' : firebaseConfigured ? 'firebase' : 'unconfigured',
    firebaseConfigured,
    demoMode,
    firebaseError: firebaseConfigured ? null : getFirebaseInitError()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/users', userRoutes);
app.use('/api/columns', columnRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API રૂટ મળ્યો નથી.' });
});

if (fs.existsSync(clientDistDir)) {
  app.use(express.static(clientDistDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDistDir, 'index.html'));
  });
} else {
  app.use((_req, res) => {
    res.status(404).json({ error: 'API રૂટ મળ્યો નથી.' });
  });
}

app.listen(PORT, () => {
  const mode =
    process.env.DEMO_MODE === 'true'
      ? 'DEMO MODE'
      : isFirebaseConfigured()
        ? 'FIREBASE MODE'
        : 'UNCONFIGURED (Add serviceAccountKey.json or set DEMO_MODE=true)';
  console.log(`Server running on http://localhost:${PORT} [${mode}]`);
});
