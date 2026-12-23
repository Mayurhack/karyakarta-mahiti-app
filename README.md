# કાર્યકર્તા માહિતી વ્યવસ્થાપન (Gujarati MERN + Firebase Web App)

React + Node.js + Express + Firebase (Authentication & Cloud Firestore) પર આધારિત ગુજરાતી વેબ એપ્લિકેશન.

## મુખ્ય સુવિધાઓ

- **સંપૂર્ણ ગુજરાતી ઇન્ટરફેસ** (ફોર્મ્સ, ટેબલ, ફિલ્ટર્સ, મેસેજ, CSV એક્સપોર્ટ)
- **બધી ૧૨ વિગતો**:
  1. નામ (Name)
  2. સરનામું (Address)
  3. અભ્યાસ / વ્યવસાય (Study / Work)
  4. ફોન નંબર (Phone No.)
  5. જવાબદારી (Javabdari)
  6. વર્ગ શિક્ષિત (Dropdown: કોઈ વર્ગ નથી થયો, પ્રારંભિક વર્ગ, પ્રાથમિક વર્ગ, સંઘ શિક્ષા વર્ગ, ક.વ.વ.-૧, ક.વ.વ.-૨)
  7. ગણવેશ (Dropdown: પૂર્ણ, અપૂર્ણ)
  8. શાખા / સાપ્તાહિક મિલન
  9. વસ્તી
  10. નગર
  11. જન્મ દિનાંક
  12. બ્લડ ગ્રુપ
- **Role-Based Access Control (Firebase Auth + Express API)**:
  - **Admin (એડમિન)**: Email + Password લૉગિન → માહિતી ઉમેરી શકે (Add), જોઈ શકે, સુધારી/અપડેટ કરી શકે (Edit & Update), ડિલીટ કરી શકે (Delete), અને નવા યુઝર્સ બનાવી શકે.
  - **Normal User (સામાન્ય યુઝર)**: Email + Password લૉગિન → માહિતી જોઈ શકે અને સુધારી/અપડેટ કરી શકે (Edit & Update). Add કે Delete કરી શકતા નથી.

---

## ૧. ઇન્સ્ટોલેશન

```bash
npm install
npm --prefix server install
npm --prefix client install
```

## ૨. તરત જ ટેસ્ટ કરવા માટે (Demo Mode)

ડિફૉલ્ટ રીતે `server/.env` માં `DEMO_MODE=true` સેટ કરેલ છે જેથી તમે Firebase ક્રેડેન્શિયલ્સ વગર પણ એપ્લિકેશન ચલાવી શકો:

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`
- ડેમો લૉગિન:
  - **Admin**: `admin@sangh.local` / `Admin@123`
  - **Normal User**: `user@sangh.local` / `User@123`

## ૩. Firebase (Firestore + Auth) સાથે જોડવા માટે

1. [Firebase Console](https://console.firebase.google.com/) માં નવો પ્રોજેક્ટ બનાવો.
2. **Authentication → Sign-in method** માં **Email/Password** ચાલુ કરો.
3. **Firestore Database** બનાવો અને `firestore.rules` માં આપેલા નિયમો લાગુ કરો.
4. **Project Settings → Service accounts → Generate new private key** પરથી JSON ફાઇલ ડાઉનલોડ કરીને `server/serviceAccountKey.json` તરીકે સાચવો.
5. `server/.env` અપડેટ કરો:
   ```env
   PORT=5000
   CLIENT_ORIGIN=http://localhost:5173
   FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json
   DEMO_MODE=false
   ```
6. **Project Settings → General → Your apps (Web)** માંથી Firebase Web Config લઈને `client/.env` બનાવો (`client/.env.example` મુજબ):
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```
7. પ્રથમ એડમિન અને સામાન્ય યુઝર બનાવવા માટે:
   ```bash
   npm --prefix server run seed:admin -- admin@example.com StrongPass123 admin "મુખ્ય એડમિન"
   npm --prefix server run seed:admin -- user@example.com StrongPass123 user "સામાન્ય યુઝર"
   ```
8. હવે એપ ચલાવો:
   ```bash
   npm run dev
   ```
