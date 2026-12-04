// שכבת נתונים אחת לכל האפליקציה.
// עם הגדרות Firebase → Realtime Database + Auth. בלי → localStorage (מצב הדגמה מקומי).
import { FIREBASE_ENABLED, firebaseConfig, DEMO_ADMIN_PASSWORD } from '../config.js'
import { randomId } from './utils.js'

const clean = (o) => JSON.parse(JSON.stringify(o ?? null))

/* ───────────────────────── Firebase ───────────────────────── */
let fbPromise = null
function fb() {
  if (!fbPromise) {
    fbPromise = (async () => {
      const [{ initializeApp }, dbm, authm] = await Promise.all([
        import('firebase/app'),
        import('firebase/database'),
        import('firebase/auth'),
      ])
      const app = initializeApp(firebaseConfig)
      return { db: dbm.getDatabase(app), auth: authm.getAuth(app), dbm, authm }
    })()
  }
  return fbPromise
}

const firebaseStore = {
  async push(path, value) {
    const { db, dbm } = await fb()
    const r = dbm.push(dbm.ref(db, path))
    await dbm.set(r, clean(value))
    return r.key
  },
  async set(path, value) {
    const { db, dbm } = await fb()
    await dbm.set(dbm.ref(db, path), clean(value))
  },
  async update(path, patch) {
    const { db, dbm } = await fb()
    await dbm.update(dbm.ref(db, path), clean(patch))
  },
  async get(path) {
    const { db, dbm } = await fb()
    const snap = await dbm.get(dbm.ref(db, path))
    return snap.exists() ? snap.val() : null
  },
  async list(path, limit = 1000) {
    const { db, dbm } = await fb()
    const snap = await dbm.get(dbm.query(dbm.ref(db, path), dbm.limitToLast(limit)))
    const val = snap.exists() ? snap.val() : {}
    return Object.entries(val).map(([id, v]) => ({ id, ...v }))
  },
  async login(email, password) {
    const { auth, authm } = await fb()
    const cred = await authm.signInWithEmailAndPassword(auth, email, password)
    const isAdmin = await this.get(`admins/${cred.user.uid}`)
    if (isAdmin !== true) {
      await authm.signOut(auth)
      throw new Error(`המשתמש מחובר אך אינו מוגדר כאדמין. הוסף ב-Firebase: admins/${cred.user.uid} = true`)
    }
    return { email: cred.user.email }
  },
  async logout() {
    const { auth, authm } = await fb()
    await authm.signOut(auth)
  },
  async onAuth(cb) {
    const { auth, authm } = await fb()
    return authm.onAuthStateChanged(auth, async (u) => {
      if (!u) return cb(null)
      try {
        const ok = (await this.get(`admins/${u.uid}`)) === true
        cb(ok ? { email: u.email } : null)
      } catch {
        cb(null)
      }
    })
  },
}

/* ───────────────────────── Local (demo) ───────────────────────── */
const LS = 'repli:db'
const readDb = () => {
  try { return JSON.parse(localStorage.getItem(LS)) || {} } catch { return {} }
}
const writeDb = (db) => {
  try { localStorage.setItem(LS, JSON.stringify(db)) } catch { /* ignore */ }
}
const walk = (db, path, create = false) => {
  const parts = path.split('/').filter(Boolean)
  let node = db
  for (let i = 0; i < parts.length - 1; i++) {
    if (node[parts[i]] == null) {
      if (!create) return [null, null]
      node[parts[i]] = {}
    }
    node = node[parts[i]]
  }
  return [node, parts[parts.length - 1]]
}
const authListeners = new Set()
const localUser = () => {
  try { return sessionStorage.getItem('repli:admin') ? { email: 'demo@repli.local' } : null } catch { return null }
}

const localStore = {
  async push(path, value) {
    const id = `${Date.now().toString(36)}${randomId(6)}`
    await this.set(`${path}/${id}`, value)
    return id
  },
  async set(path, value) {
    const db = readDb()
    const [node, key] = walk(db, path, true)
    node[key] = clean(value)
    writeDb(db)
  },
  async update(path, patch) {
    const cur = (await this.get(path)) || {}
    await this.set(path, { ...cur, ...clean(patch) })
  },
  async get(path) {
    const [node, key] = walk(readDb(), path)
    return node ? node[key] ?? null : null
  },
  async list(path) {
    const val = (await this.get(path)) || {}
    return Object.entries(val).map(([id, v]) => ({ id, ...v }))
  },
  async login(_email, password) {
    if (password !== DEMO_ADMIN_PASSWORD) throw new Error('סיסמה שגויה')
    sessionStorage.setItem('repli:admin', '1')
    authListeners.forEach((cb) => cb(localUser()))
    return localUser()
  },
  async logout() {
    sessionStorage.removeItem('repli:admin')
    authListeners.forEach((cb) => cb(null))
  },
  async onAuth(cb) {
    authListeners.add(cb)
    cb(localUser())
    return () => authListeners.delete(cb)
  },
}

const S = FIREBASE_ENABLED ? firebaseStore : localStore
export const STORE_MODE = FIREBASE_ENABLED ? 'firebase' : 'local'

/* ───────────────────────── API ציבורי ───────────────────────── */
export const store = {
  saveScan: (scan) =>
    S.push('scans', {
      query: scan.query,
      mode: scan.mode,
      ts: Date.now(),
      score: scan.score ?? null,
      pendingReplies: scan.pendingReplies ?? null,
      business: scan.business,
      competitors: scan.competitors,
      reviews: scan.reviews,
    }),
  trackEvent: (type, meta = {}) => S.push('events', { type, ts: Date.now(), ...meta }).catch(() => {}),
  saveSignup: (data) => S.push('signups', { ...data, ts: Date.now(), status: 'new' }),
  saveCancellation: (data) => S.push('cancellations', { ...data, ts: Date.now(), status: 'pending' }),
  saveFeedback: (slug, data) => S.push(`feedback/${slug}`, { ...data, ts: Date.now() }),

  getReport: (id) => S.get(`reports/${id}`),
  setReport: (id, data) => S.set(`reports/${id}`, data),
  updateReport: (id, patch) => S.update(`reports/${id}`, patch),
  getBusiness: (slug) => S.get(`businesses/${slug}`),
  setBusiness: (slug, data) => S.set(`businesses/${slug}`, data),
  updateScan: (id, patch) => S.update(`scans/${id}`, patch),

  update: (path, patch) => S.update(path, patch),
  list: (path) => S.list(path),
  login: (email, password) => S.login(email, password),
  logout: () => S.logout(),
  onAuth: (cb) => S.onAuth(cb),
}
