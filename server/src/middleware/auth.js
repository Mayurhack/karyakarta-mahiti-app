import { getAuth, getDb, isFirebaseConfigured } from '../config/firebaseAdmin.js';
import { verifyDemoToken } from '../services/demoStore.js';

export function isDemoModeEnabled() {
  return process.env.DEMO_MODE === 'true' || !isFirebaseConfigured();
}

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'પ્રમાણપત્ર ટોકન મળ્યું નથી. કૃપા કરીને ફરીથી લૉગિન કરો.'
      });
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      return res.status(401).json({
        error: 'અમાન્ય ટોકન. કૃપા કરીને ફરીથી લૉગિન કરો.'
      });
    }

    if (process.env.DEMO_MODE === 'true') {
      const demoUser = verifyDemoToken(token);
      if (!demoUser) {
        return res.status(401).json({
          error: 'ડેમો સત્ર સમાપ્ત થઈ ગયું છે. કૃપા કરીને ફરીથી લૉગિન કરો.'
        });
      }
      req.user = demoUser;
      req.authMode = 'demo';
      return next();
    }

    if (!isFirebaseConfigured()) {
      return res.status(503).json({
        error: 'Firebase સર્વર રૂપરેખાંકિત નથી. કૃપા કરીને Firebase ક્રેડેન્શિયલ્સ સેટ કરો અથવા DEMO_MODE=true વાપરો.'
      });
    }

    const decoded = await getAuth().verifyIdToken(token);
    const db = getDb();
    const userDoc = await db.collection('users').doc(decoded.uid).get();

    let role = decoded.role === 'admin' || decoded.admin === true ? 'admin' : 'user';
    let name = decoded.name || decoded.email || '';

    if (userDoc.exists) {
      const data = userDoc.data();
      if (data.role === 'admin' || data.role === 'user') {
        role = data.role;
      }
      if (data.name) {
        name = data.name;
      }
    } else {
      // Auto-register user profile document on first login if not present
      await db.collection('users').doc(decoded.uid).set(
        {
          uid: decoded.uid,
          email: decoded.email || '',
          name,
          role,
          createdAt: new Date().toISOString()
        },
        { merge: true }
      );
    }

    req.user = {
      uid: decoded.uid,
      email: decoded.email || '',
      name,
      role
    };
    req.authMode = 'firebase';
    return next();
  } catch (err) {
    console.error('Authentication error:', err.message);
    return res.status(401).json({
      error: 'લૉગિન ચકાસણી નિષ્ફળ ગઈ. કૃપા કરીને ફરીથી લૉગિન કરો.'
    });
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      error: 'આ ક્રિયા માત્ર એડમિન માટે જ મંજૂર છે.'
    });
  }
  return next();
}
