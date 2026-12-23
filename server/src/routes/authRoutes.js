import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { demoLogin } from '../services/demoStore.js';

const router = Router();

router.post('/demo-login', (req, res) => {
  if (process.env.DEMO_MODE !== 'true') {
    return res.status(400).json({
      error: 'ડેમો મોડ ચાલુ નથી. Firebase Auth વડે લૉગિન કરો.'
    });
  }

  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({
      error: 'ઇમેઇલ અને પાસવર્ડ બંને દાખલ કરો.'
    });
  }

  const session = demoLogin(email, password);
  if (!session) {
    return res.status(401).json({
      error: 'ખોટો ઇમેઇલ અથવા પાસવર્ડ.'
    });
  }

  return res.json(session);
});

router.get('/me', authenticate, (req, res) => {
  return res.json({
    user: req.user,
    mode: req.authMode
  });
});

export default router;
