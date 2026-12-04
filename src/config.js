const env = import.meta.env || {}

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: env.VITE_FIREBASE_DATABASE_URL,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}

export const FIREBASE_ENABLED = Boolean(firebaseConfig.apiKey && firebaseConfig.databaseURL)

// סיסמת אדמין למצב הדגמה מקומי בלבד (כש-Firebase לא מוגדר). בפרודקשן הכניסה היא דרך Firebase Auth.
export const DEMO_ADMIN_PASSWORD = 'repli-demo'

export const CHECKOUT = {
  trial: env.VITE_CHECKOUT_TRIAL || '',
  starter: env.VITE_CHECKOUT_STARTER || '',
  pro: env.VITE_CHECKOUT_PRO || '',
  scale: env.VITE_CHECKOUT_SCALE || '',
}

export const LEGAL = {
  brand: 'Repli',
  operator: env.VITE_LEGAL_NAME || 'איתי בן מנחם (עוסק מורשה)',
  id: env.VITE_LEGAL_ID || '000000000',
  address: env.VITE_LEGAL_ADDRESS || 'כתובת העסק',
  email: env.VITE_CONTACT_EMAIL || 'hello@repli.co.il',
  phone: env.VITE_CONTACT_PHONE || '050-0000000',
  parent: 'StatusUp',
  updated: 'דצמבר 2026',
}

export const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    price: 149,
    tagline: 'לעסק שרוצה לענות לכל ביקורת, בלי לחשוב על זה',
    features: ['ניטור ביקורות בגוגל', 'מחולל תגובות AI בעברית', 'התראה על כל ביקורת חדשה', 'דוח מוניטין חודשי'],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 249,
    popular: true,
    tagline: 'לעסק שרוצה יותר ביקורות ולנצח את המתחרים',
    features: ['הכול ב-Starter', 'מערכת QR חכמה לאיסוף ביקורות', 'משוב פרטי ישיר לבעל העסק', 'השוואה רציפה ל-3 מתחרים', 'קישור מעקב חי'],
  },
  {
    id: 'scale',
    name: 'Scale',
    price: 399,
    tagline: 'לרשתות ולעסקים עם כמה סניפים',
    features: ['הכול ב-Pro', 'עד 3 סניפים', 'טון דיבור מותאם למותג', 'ליווי אישי ואונבורדינג'],
  },
]

export const TRIAL = { price: 49, days: 14, convertsTo: 'pro' }
