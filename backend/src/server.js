// PUC Cover Page (Premier University) — backend API
// Express + MongoDB (Mongoose). All user data lives in MongoDB Atlas, so
// redeploying or restarting this server (e.g. on Render) never wipes users,
// saved covers or requests — unlike the old data/db.json file store.
// Seed data (teachers / courses / departments) still lives in data/*.json:
// teachers/courses add-only sync on every boot (EEE courses exact-sync),
// departments seed only when empty. See seedIfEmpty() below.
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const PORT = process.env.PORT || 5000;
// No hard-coded fallback secret: if JWT_SECRET is missing, use a random
// per-boot secret (logins reset on restart) instead of a known string
// anyone could use to forge an admin token. Set JWT_SECRET in production.
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
if (!process.env.JWT_SECRET) console.warn('WARNING: JWT_SECRET is not set — using a temporary random secret; all logins will reset on restart.');
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const MONGODB_URI = process.env.MONGODB_URI || '';
// Gemini powers the AI features (teacher search, data refresh, notification
// writing). The key comes only from the environment — never from code.
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
// Password-reset email via Brevo (free tier). Without these the email step
// is skipped and the admin can reset a password manually from the panel.
const BREVO_API_KEY = process.env.BREVO_API_KEY || '';
const BREVO_SENDER_EMAIL = process.env.BREVO_SENDER_EMAIL || '';
const SITE_URL = (process.env.SITE_URL || 'https://puc-cover.vercel.app').replace(/\/$/, '');
const UNIV_NAME = 'Premier University, Chattogram';
const UNIV_DOMAIN = 'puc.ac.bd';

const readJson = (name) => JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8'));

// ---------- models ----------
const idField = { type: String, default: () => crypto.randomUUID() };

const User = mongoose.model('User', new mongoose.Schema({
  _id: idField,
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  resetTokenHash: { type: String, default: '' },
  resetTokenExpiry: { type: Date, default: null },
  emailVerified: { type: Boolean, default: false },
  verifyTokenHash: { type: String, default: '' },
  verifyTokenExpiry: { type: Date, default: null },
  mustChangePassword: { type: Boolean, default: false },
  role: { type: String, default: 'student' },
  studentId: { type: String, default: '' },
  contactNo: { type: String, default: '' },
  group: { type: String, default: '' },
  sessionTerm: { type: String, default: '' },
  sessionYear: { type: String, default: '' },
  department: { type: String, default: '' },
  semester: { type: String, default: '' },
  section: { type: String, default: '' },
  batch: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
}));

const Cover = mongoose.model('Cover', new mongoose.Schema({
  _id: idField,
  userId: { type: String, required: true, index: true },
  type: { type: String, default: 'assignment' },
  status: { type: String, default: 'completed' },
  data: { type: mongoose.Schema.Types.Mixed, default: {} },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
}));

const Request = mongoose.model('Request', new mongoose.Schema({
  _id: idField,
  userId: { type: String, required: true },
  userName: { type: String, default: '' },
  userEmail: { type: String, default: '' },
  type: { type: String, required: true },
  title: { type: String, required: true },
  details: { type: String, required: true },
  status: { type: String, default: 'pending' },
  createdAt: { type: Date, default: Date.now },
}));

const Broadcast = mongoose.model('Broadcast', new mongoose.Schema({
  _id: idField,
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, default: 'info' },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
}));

const Teacher = mongoose.model('Teacher', new mongoose.Schema({
  _id: idField,
  name: { type: String, required: true },
  designation: { type: String, default: '' },
  department: { type: String, required: true },
  email: { type: String },
}));

const Course = mongoose.model('Course', new mongoose.Schema({
  _id: idField,
  code: { type: String, required: true },
  title: { type: String, required: true },
  department: { type: String, required: true },
}));

const Department = mongoose.model('Department', new mongoose.Schema({
  _id: idField,
  code: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  short: { type: String, default: '' },
}));

const Meta = mongoose.model('Meta', new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  value: { type: Number, default: 0 },
}));

// Convert a lean Mongoose object to the plain shape the API has always used.
const out = (doc) => {
  if (Array.isArray(doc)) return doc.map(out);
  if (!doc) return doc;
  const { _id, __v, ...rest } = doc;
  return { id: _id, ...rest };
};

// ---------- seed + sync ----------
// Teachers and courses are synced from data/*.json on every boot: entries
// that are new in the JSON files are inserted, and nothing already in the
// database is ever removed or overwritten — so data updates deploy with a
// plain restart, while teachers/courses added through the admin panel
// survive redeploys. Departments are only seeded on first run.
// Exception: EEE courses are exact-synced (see below) because the EEE list
// was fully replaced from the official EEE handbook on 28 Dec 2026 and the
// old EEE courses must disappear from the live database too.
async function seedIfEmpty() {
  const teacherRows = readJson('teachers.json');
  const existingTeachers = await Teacher.find({}, 'department name').lean();
  const teacherKey = (t) => `${t.department}|${(t.name || '').trim().toLowerCase()}`;
  const knownTeachers = new Set(existingTeachers.map(teacherKey));
  const newTeachers = teacherRows.filter((t) => !knownTeachers.has(teacherKey(t)));
  if (newTeachers.length) {
    await Teacher.insertMany(newTeachers);
    console.log(`Added ${newTeachers.length} teachers from data/teachers.json`);
  }

  const byDept = readJson('courses.json');
  const rows = [];
  for (const [department, list] of Object.entries(byDept)) {
    for (const c of list) rows.push({ department, code: c.code, title: c.title });
  }
  const existingCourses = await Course.find({}, 'department code title').lean();
  const courseKey = (c) => `${c.department}|${(c.code || '').trim().toUpperCase()}`;
  const knownCourses = new Set(existingCourses.map(courseKey));
  const newCourses = rows.filter((c) => !knownCourses.has(courseKey(c)));
  if (newCourses.length) {
    await Course.insertMany(newCourses);
    console.log(`Added ${newCourses.length} courses from data/courses.json`);
  }

  // EEE exact sync: delete EEE courses that are no longer in courses.json
  // and refresh titles of the ones that remain, so the live EEE list matches
  // the handbook exactly. Other departments keep insert-only behaviour.
  const eeeRows = rows.filter((c) => c.department === 'EEE');
  const eeeByCode = new Map(eeeRows.map((c) => [(c.code || '').trim().toUpperCase(), c]));
  const staleEee = existingCourses.filter(
    (c) => c.department === 'EEE' && !eeeByCode.has((c.code || '').trim().toUpperCase())
  );
  if (staleEee.length) {
    await Course.deleteMany({ _id: { $in: staleEee.map((c) => c._id) } });
    console.log(`Removed ${staleEee.length} old EEE courses not in data/courses.json`);
  }
  for (const c of existingCourses) {
    if (c.department !== 'EEE') continue;
    const wanted = eeeByCode.get((c.code || '').trim().toUpperCase());
    if (wanted && wanted.title !== c.title) {
      await Course.updateOne({ _id: c._id }, { $set: { title: wanted.title } });
    }
  }

  if ((await Department.countDocuments()) === 0) {
    await Department.insertMany(readJson('departments.json'));
    console.log('Seeded departments from data/departments.json');
  }
}

const app = express();
// Render sits behind one proxy hop; trust it so req.ip is the real client
// IP (login/AI rate limits) instead of the proxy's. Never trust a raw
// x-forwarded-for header from the client — it is spoofable.
app.set('trust proxy', 1);
app.disable('x-powered-by');
// CORS allowlist: only this project's own frontends (+ local dev). Extra
// origins can be added via CORS_ORIGINS (comma-separated) without a code change.
const ALLOWED_ORIGINS = new Set([
  'https://puc-cover.vercel.app', 'https://puc-cover.netlify.app',
  'http://localhost:5173', 'http://127.0.0.1:5173',
  ...(process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
]);
app.use(cors({
  origin(origin, callback) {
    // Non-browser clients send no Origin; browser calls must be allowlisted.
    if (!origin || ALLOWED_ORIGINS.has(origin)) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS'));
  },
}));
app.use(express.json({ limit: '1mb' }));
// Basic security headers for API responses (no extra dependency needed).
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (req.path.startsWith('/api/auth') || req.path.startsWith('/api/admin')) {
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
});

// ---------- helpers ----------
const publicUser = (u) => ({
  id: u.id || u._id, name: u.name, email: u.email, role: u.role, emailVerified: !!u.emailVerified, mustChangePassword: !!u.mustChangePassword,
  studentId: u.studentId || '', contactNo: u.contactNo || '', department: u.department || '',
  semester: u.semester || '', section: u.section || '', batch: u.batch || '',
  group: u.group || '', sessionTerm: u.sessionTerm || '', sessionYear: u.sessionYear || '',
});

function sign(user) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d', algorithm: 'HS256' });
}

// Authentication + fresh authorization: the token proves identity, but the
// role is re-read from the database on every request, so a demoted/deleted
// account loses access immediately instead of when the 7-day token expires.
// A temporary (admin-reset) password may only reach change-password/me.
async function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ message: 'Login required' });
  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ message: 'Session expired, please log in again' });
  }
  try {
    if (payload.id === 'admin' && payload.role === 'admin') {
      req.user = { id: 'admin', email: payload.email, role: 'admin' };
      return next();
    }
    const user = await User.findById(payload.id).select('email role mustChangePassword').lean();
    if (!user) return res.status(401).json({ message: 'Session expired, please log in again' });
    if (user.mustChangePassword && !['/api/auth/change-password', '/api/auth/me'].includes(req.path)) {
      return res.status(403).json({ message: 'Please set a new password first' });
    }
    req.user = { id: user._id, email: user.email, role: user.role };
    return next();
  } catch (err) {
    return next(err);
  }
}

function adminOnly(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Admin access only' });
  return next();
}

const clean = (v) => (typeof v === 'string' ? v.trim() : '');

// Wrap async handlers so a database error becomes a clean 500, not a hang.
const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ---------- Gemini AI ----------
// Errors are thrown as { status, message } so route handlers can reply with
// res.status(err.status).json({ message: err.message }).
async function geminiGenerate(prompt) {
  if (!GEMINI_API_KEY) {
    throw { status: 503, message: 'AI is not configured yet. Admin: set GEMINI_API_KEY in the server environment.' };
  }
  const body = { contents: [{ parts: [{ text: prompt }] }] };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  let data;
  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
        body: JSON.stringify(body),
        signal: controller.signal,
      },
    );
    data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw { status: 502, message: `AI service error (${resp.status}). Please try again later.` };
    }
  } catch (err) {
    if (err && err.status) throw err;
    if (err && err.name === 'AbortError') {
      throw { status: 502, message: 'AI request timed out. Please try again.' };
    }
    throw { status: 502, message: 'Could not reach the AI service. Please try again later.' };
  } finally {
    clearTimeout(timer);
  }
  const candidate = data.candidates?.[0] || {};
  const text = (candidate.content?.parts || []).map((p) => p.text || '').join('');
  return { text, sources: [] };
}

// Pull the first JSON object/array out of an AI reply (models often wrap it
// in prose or markdown fences). Returns null when nothing parses.
function parseJsonLoose(text) {
  if (!text) return null;
  const match = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]);
  } catch {
    return null;
  }
}

const aiError = (res, err) =>
  res.status(err?.status || 500).json({ message: err?.message || 'Server error, please try again' });

// True only for the university's own domain (puc.ac.bd or a subdomain) —
// the strict check behind AI auto-adding a teacher.
function isUnivUrl(url) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === UNIV_DOMAIN || host.endsWith(`.${UNIV_DOMAIN}`);
  } catch {
    return false;
  }
}

// ---------- Exa web search (official site only) ----------
// Gemini's Google Search grounding is paid-tier only, so searching is done
// with Exa (free tier) restricted to the university domain, and Gemini only
// extracts structured data from the pages Exa returns.
const EXA_API_KEY = process.env.EXA_API_KEY || '';

async function exaSearchOfficial(query, numResults = 5) {
  if (!EXA_API_KEY) {
    throw { status: 503, message: 'AI search is not configured yet. Admin: set EXA_API_KEY in the server environment.' };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  let data;
  try {
    const resp = await fetch('https://api.exa.ai/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': EXA_API_KEY },
      body: JSON.stringify({
        query,
        numResults,
        includeDomains: [UNIV_DOMAIN],
        contents: { text: { maxCharacters: 8000 } },
      }),
      signal: controller.signal,
    });
    data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw { status: 502, message: `AI search service error (${resp.status}). Please try again later.` };
    }
  } catch (err) {
    if (err && err.status) throw err;
    if (err && err.name === 'AbortError') {
      throw { status: 502, message: 'AI search timed out. Please try again.' };
    }
    throw { status: 502, message: 'Could not reach the AI search service. Please try again later.' };
  } finally {
    clearTimeout(timer);
  }
  return (data.results || [])
    .filter((r) => r && r.url && isUnivUrl(r.url))
    .map((r) => ({ title: clean(r.title), url: r.url, text: String(r.text || '').slice(0, 8000) }));
}

function formatSources(results) {
  return results
    .map((r, i) => `[${i + 1}] ${r.title}\nURL: ${r.url}\n${r.text}`)
    .join('\n\n---\n\n');
}

// Optional login for public endpoints: returns { id, name, email } when a
// valid Bearer token is present, otherwise null (guest).
async function optionalUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    if (payload.id === 'admin' && payload.role === 'admin') return { id: 'admin', name: 'PUC Cover Admin', email: payload.email || '' };
    const user = await User.findById(payload.id).lean();
    if (!user) return null;
    return { id: user._id, name: user.name, email: user.email };
  } catch {
    return null;
  }
}

// ---------- health ----------
app.get('/api/health', h(async (req, res) => {
  const [teachers, courses] = await Promise.all([Teacher.countDocuments(), Course.countDocuments()]);
  res.json({ ok: true, service: 'puc-cover-page-backend', teachers, courses });
}));

// ---------- public data ----------
app.get('/api/departments', h(async (req, res) => {
  res.json(out(await Department.find().lean()));
}));

app.get('/api/teachers', h(async (req, res) => {
  const dept = clean(req.query.department);
  const q = clean(req.query.q).toLowerCase();
  const filter = {};
  if (dept) filter.department = dept;
  if (q) filter.name = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  res.json(out(await Teacher.find(filter).lean()));
}));

app.get('/api/courses', h(async (req, res) => {
  const dept = clean(req.query.department);
  const q = clean(req.query.q);
  const filter = {};
  if (dept) filter.department = dept;
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ code: rx }, { title: rx }];
  }
  res.json(out(await Course.find(filter).lean()));
}));

app.get('/api/broadcasts/active', h(async (req, res) => {
  res.json(out(await Broadcast.find({ isActive: true }).sort({ createdAt: -1 }).lean()));
}));

app.get('/api/stats', h(async (req, res) => {
  const [teachers, courses, departments, covers, users, meta] = await Promise.all([
    Teacher.countDocuments(), Course.countDocuments(), Department.countDocuments(),
    Cover.countDocuments(), User.countDocuments(), Meta.findOne({ key: 'downloads' }).lean(),
  ]);
  res.json({ teachers, courses, departments, covers, downloads: meta?.value || 0, users });
}));

// ---------- auth ----------
app.post('/api/auth/register', h(async (req, res) => {
  const name = clean(req.body.name);
  const email = clean(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (name.length < 2) return res.status(400).json({ message: 'Please enter your full name' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'Please enter a valid email address' });
  if (password.length < 8 || password.length > 128) return res.status(400).json({ message: 'Password must be 8 to 128 characters' });
  if (await User.findOne({ email })) return res.status(409).json({ message: 'An account with this email already exists' });

  const user = await User.create({
    name, email,
    passwordHash: await bcrypt.hash(password, 10),
    role: 'student',
    studentId: clean(req.body.studentId), contactNo: clean(req.body.contactNo),
    department: clean(req.body.department), semester: clean(req.body.semester),
    section: clean(req.body.section), batch: clean(req.body.batch),
    group: clean(req.body.group), sessionTerm: clean(req.body.sessionTerm), sessionYear: clean(req.body.sessionYear),
  });
  sendVerificationEmail(user).catch(() => {});
  return res.status(201).json({ token: sign({ id: user._id, email: user.email, role: user.role }), user: publicUser(user) });
}));

// Login brute-force guard: 10 failed attempts per IP+email in 15 minutes,
// then further tries are refused until the window passes. Successful login
// clears the counter. In-memory is fine for a single free-tier instance.
const loginAttempts = new Map();
const LOGIN_MAX_FAILS = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const loginKey = (req, email) => `${req.ip || 'unknown'}|${email}`;
function loginBlocked(req, email) {
  const rec = loginAttempts.get(loginKey(req, email));
  if (!rec) return false;
  if (Date.now() - rec.firstAt > LOGIN_WINDOW_MS) {
    loginAttempts.delete(loginKey(req, email));
    return false;
  }
  return rec.count >= LOGIN_MAX_FAILS;
}
function loginFailed(req, email) {
  const key = loginKey(req, email);
  const rec = loginAttempts.get(key);
  if (!rec || Date.now() - rec.firstAt > LOGIN_WINDOW_MS) {
    loginAttempts.set(key, { count: 1, firstAt: Date.now() });
  } else {
    rec.count += 1;
  }
}
function loginSucceeded(req, email) {
  loginAttempts.delete(loginKey(req, email));
}

app.post('/api/auth/login', h(async (req, res) => {
  const email = clean(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (loginBlocked(req, email)) {
    return res.status(429).json({ message: 'Too many failed login attempts. Please wait 15 minutes and try again.' });
  }
  const fail = (message) => {
    loginFailed(req, email);
    return res.status(401).json({ message });
  };

  // Admin login comes only from backend/.env — never hard-coded.
  if (ADMIN_EMAIL && ADMIN_PASSWORD && email === ADMIN_EMAIL) {
    const given = crypto.createHash('sha256').update(password).digest();
    const expected = crypto.createHash('sha256').update(ADMIN_PASSWORD).digest();
    if (!crypto.timingSafeEqual(given, expected)) return fail('Invalid email or password');
    const adminUser = { id: 'admin', name: 'PUC Cover Admin', email: ADMIN_EMAIL, role: 'admin' };
    loginSucceeded(req, email);
    return res.json({ token: sign(adminUser), user: { ...adminUser, studentId: '', contactNo: '', department: '', semester: '', section: '', batch: '', group: '', sessionTerm: '', sessionYear: '' } });
  }

  const user = await User.findOne({ email });
  // Generic message: never reveal whether the email is registered.
  if (!user) return fail('Invalid email or password');
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return fail('Invalid email or password');
  loginSucceeded(req, email);
  return res.json({ token: sign({ id: user._id, email: user.email, role: user.role }), user: publicUser(user) });
}));

// ---------- forgot / reset password ----------
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const resetAttempts = new Map();

async function sendBrevoEmail(email, subject, htmlContent) {
  if (!BREVO_API_KEY || !BREVO_SENDER_EMAIL) {
    console.error('Brevo email skipped: BREVO_API_KEY or BREVO_SENDER_EMAIL not set');
    return false;
  }
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: 'PUC Cover Page', email: BREVO_SENDER_EMAIL },
      to: [{ email }],
      subject,
      htmlContent,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    // Server-side only (Render logs) — never shown to the student, so the
    // forgot-password reply cannot leak account or config details.
    console.error('Brevo email failed:', res.status, (await res.text()).slice(0, 300));
  }
  return res.ok;
}

app.post('/api/auth/forgot-password', h(async (req, res) => {
  const email = clean(req.body.email).toLowerCase();
  // Same reply whether or not the account exists, so this cannot be used
  // to check which emails are registered.
  const reply = { message: 'If an account exists with this email, a password reset link has been sent. Please check your inbox (and spam folder).' };
  if (!email) return res.json(reply);
  const key = `${req.ip || 'unknown'}|${email}`;
  const now = Date.now();
  const hits = (resetAttempts.get(key) || []).filter((ts) => now - ts < 60 * 60 * 1000);
  if (hits.length >= 5) return res.json(reply);
  hits.push(now);
  resetAttempts.set(key, hits);
  const user = await User.findOne({ email });
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    user.resetTokenHash = sha256(token);
    user.resetTokenExpiry = new Date(now + 60 * 60 * 1000);
    await user.save();
    try {
      await sendResetEmail(email, `${SITE_URL}/reset-password?token=${token}`);
    } catch (err) {
      console.error('Brevo reset email error:', err.message);
      // Email failed (service down / not configured) — the admin manual
      // reset in the panel is the fallback. Never leak this to the caller.
    }
  }
  return res.json(reply);
}));

app.post('/api/auth/reset-password', h(async (req, res) => {
  const token = clean(req.body.token);
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (password.length < 8 || password.length > 128) return res.status(400).json({ message: 'Password must be 8 to 128 characters' });
  if (!token) return res.status(400).json({ message: 'This reset link is invalid or has expired. Please request a new one.' });
  const user = await User.findOne({ resetTokenHash: sha256(token) });
  if (!user || !user.resetTokenExpiry || user.resetTokenExpiry.getTime() < Date.now()) {
    return res.status(400).json({ message: 'This reset link is invalid or has expired. Please request a new one.' });
  }
  user.passwordHash = await bcrypt.hash(password, 10);
  user.resetTokenHash = '';
  user.resetTokenExpiry = null;
  await user.save();
  return res.json({ message: 'Password updated. You can now sign in with your new password.' });
}));

// Admin fallback: set a temporary password for a student who cannot use the
// email link. Returned once — the admin passes it to the student, who
// should change it after signing in.
app.post('/api/admin/users/:id/reset-password', auth, adminOnly, h(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  const tempPassword = crypto.randomBytes(6).toString('base64url');
  user.passwordHash = await bcrypt.hash(tempPassword, 10);
  user.resetTokenHash = '';
  user.resetTokenExpiry = null;
  // Temporary password only opens the "set a new password" page.
  user.mustChangePassword = true;
  await user.save();
  // Email the temporary password to the student automatically.
  let emailSent = false;
  try {
    emailSent = await sendBrevoEmail(
      user.email,
      'Your temporary password — PUC Cover Page',
      `<p>The admin reset your PUC Cover Page password.</p>` +
        `<p>Your temporary password is: <strong>${tempPassword}</strong></p>` +
        `<p><a href="${SITE_URL}/login">Sign in here</a> with it — you will be asked to set your own new password right away.</p>` +
        `<p>If you did not ask for this, please contact the admin.</p>`,
    );
  } catch (err) {
    console.error('Brevo temp password email error:', err.message);
  }
  return res.json({ tempPassword, email: user.email, emailSent });
}));

async function sendResetEmail(email, resetUrl) {
  return sendBrevoEmail(
    email,
    'Reset your PUC Cover Page password',
    `<p>Someone asked to reset the password for this email on PUC Cover Page.</p>` +
      `<p><a href="${resetUrl}">Click here to set a new password</a>. The link works for 1 hour.</p>` +
      `<p>If you did not ask for this, you can ignore this email — your password stays unchanged.</p>`,
  );
}

// Soft email verification: the account works immediately; verifying only
// adds the "Email verified" badge and makes password reset reliable.
async function sendVerificationEmail(user) {
  const token = crypto.randomBytes(32).toString('hex');
  user.verifyTokenHash = sha256(token);
  user.verifyTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await user.save();
  try {
    await sendBrevoEmail(
      user.email,
      'Verify your email — PUC Cover Page',
      `<p>Welcome to PUC Cover Page!</p>` +
        `<p><a href="${SITE_URL}/verify-email?token=${token}">Click here to verify your email</a>. The link works for 24 hours.</p>` +
        `<p>Your account already works without this — verification just confirms this email is yours.</p>`,
    );
  } catch (err) {
    console.error('Brevo verification email error:', err.message);
  }
}

app.post('/api/auth/verify-email', h(async (req, res) => {
  const token = clean(req.body.token);
  if (!token) return res.status(400).json({ message: 'This verification link is invalid or has expired. Please request a new one from your profile.' });
  const user = await User.findOne({ verifyTokenHash: sha256(token) });
  if (!user || !user.verifyTokenExpiry || user.verifyTokenExpiry.getTime() < Date.now()) {
    return res.status(400).json({ message: 'This verification link is invalid or has expired. Please request a new one from your profile.' });
  }
  user.emailVerified = true;
  user.verifyTokenHash = '';
  user.verifyTokenExpiry = null;
  await user.save();
  return res.json({ message: 'Email verified. Thank you!' });
}));

app.post('/api/auth/resend-verification', auth, h(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (user.emailVerified) return res.json({ message: 'Your email is already verified.' });
  await sendVerificationEmail(user);
  return res.json({ message: 'Verification email sent. Please check your inbox (and spam folder).' });
}));

app.post('/api/auth/change-password', auth, h(async (req, res) => {
  const currentPassword = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';
  if (newPassword.length < 8 || newPassword.length > 128) return res.status(400).json({ message: 'Password must be 8 to 128 characters' });
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    return res.status(400).json({ message: 'Current password is incorrect' });
  }
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  user.mustChangePassword = false;
  await user.save();
  return res.json({ message: 'Password updated.', user: publicUser(user) });
}));

app.get('/api/auth/me', auth, h(async (req, res) => {
  if (req.user.role === 'admin') {
    return res.json({ id: 'admin', name: 'PUC Cover Admin', email: req.user.email, role: 'admin', studentId: '', contactNo: '', department: '', semester: '', section: '', batch: '', group: '', sessionTerm: '', sessionYear: '' });
  }
  const user = await User.findById(req.user.id).lean();
  if (!user) return res.status(404).json({ message: 'User not found' });
  return res.json(publicUser(user));
}));

app.put('/api/auth/profile', auth, h(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(400).json({ message: 'Profile is only available for student accounts' });
  for (const field of ['name', 'studentId', 'contactNo', 'department', 'semester', 'section', 'batch', 'group', 'sessionTerm', 'sessionYear']) {
    if (typeof req.body[field] === 'string') user[field] = req.body[field].trim();
  }
  await user.save();
  return res.json(publicUser(user));
}));

// ---------- covers (saved work) ----------
app.post('/api/covers', auth, h(async (req, res) => {
  const type = clean(req.body.type) || 'assignment';
  if (!['assignment', 'lab-report', 'lab-index', 'group-project', 'proposal'].includes(type)) {
    return res.status(400).json({ message: 'Invalid cover type' });
  }
  const data = req.body.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return res.status(400).json({ message: 'Cover data must be an object' });
  }
  if (JSON.stringify(data).length > 65536) {
    return res.status(400).json({ message: 'Cover data is too large' });
  }
  const cover = await Cover.create({
    userId: req.user.id,
    type,
    status: req.body.status === 'draft' ? 'draft' : 'completed',
    data,
  });
  return res.status(201).json(out(cover.toObject()));
}));

app.get('/api/covers', auth, h(async (req, res) => {
  const mine = await Cover.find({ userId: req.user.id }).sort({ createdAt: -1 }).lean();
  res.json(out(mine));
}));

app.delete('/api/covers/:id', auth, h(async (req, res) => {
  const deleted = await Cover.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
  if (!deleted) return res.status(404).json({ message: 'Cover not found' });
  return res.json({ ok: true });
}));

app.post('/api/covers/download', h(async (req, res) => {
  const meta = await Meta.findOneAndUpdate(
    { key: 'downloads' }, { $inc: { value: 1 } }, { upsert: true, new: true },
  );
  res.json({ downloads: meta.value });
}));

// ---------- user requests ----------
app.post('/api/requests', auth, h(async (req, res) => {
  const user = await User.findById(req.user.id).lean();
  if (!user) return res.status(403).json({ message: 'A registered account is required to submit a request' });

  const type = clean(req.body.type);
  const title = clean(req.body.title);
  const details = clean(req.body.details);
  if (!['suggestion', 'update', 'teacher-add', 'course-add'].includes(type)) return res.status(400).json({ message: 'Choose a valid request type' });
  if (!title) return res.status(400).json({ message: 'A request title is required' });
  if (title.length > 120) return res.status(400).json({ message: 'Request title must be 120 characters or fewer' });
  if (!details) return res.status(400).json({ message: 'Request details are required' });
  if (details.length > 2000) return res.status(400).json({ message: 'Request details must be 2000 characters or fewer' });

  const request = await Request.create({
    userId: user._id, userName: user.name, userEmail: user.email,
    type, title, details, status: 'pending',
  });
  return res.status(201).json(out(request.toObject()));
}));

// ---------- admin ----------
app.get('/api/admin/stats', auth, adminOnly, h(async (req, res) => {
  const [users, covers, teachers, courses, departments, broadcasts, meta] = await Promise.all([
    User.countDocuments(), Cover.countDocuments(), Teacher.countDocuments(),
    Course.countDocuments(), Department.countDocuments(), Broadcast.countDocuments(),
    Meta.findOne({ key: 'downloads' }).lean(),
  ]);
  res.json({ users, covers, downloads: meta?.value || 0, teachers, courses, departments, broadcasts });
}));

app.get('/api/admin/requests', auth, adminOnly, h(async (req, res) => {
  res.json(out(await Request.find().sort({ createdAt: -1 }).lean()));
}));

app.put('/api/admin/requests/:id', auth, adminOnly, h(async (req, res) => {
  const status = clean(req.body.status);
  if (!['pending', 'reviewing', 'solved'].includes(status)) {
    return res.status(400).json({ message: 'Status must be pending, reviewing or solved' });
  }
  const request = await Request.findById(req.params.id);
  if (!request) return res.status(404).json({ message: 'Request not found' });
  request.status = status;
  await request.save();
  return res.json(out(request.toObject()));
}));

app.post('/api/admin/teachers', auth, adminOnly, h(async (req, res) => {
  const name = clean(req.body.name);
  const department = clean(req.body.department);
  if (!name || !department) return res.status(400).json({ message: 'Teacher name and department are required' });
  const doc = { name, designation: clean(req.body.designation), department };
  const email = clean(req.body.email);
  if (email) doc.email = email;
  const teacher = await Teacher.create(doc);
  return res.status(201).json(out(teacher.toObject()));
}));

app.put('/api/admin/teachers/:id', auth, adminOnly, h(async (req, res) => {
  const teacher = await Teacher.findById(req.params.id);
  if (!teacher) return res.status(404).json({ message: 'Teacher not found' });
  for (const field of ['name', 'designation', 'department', 'email']) {
    if (typeof req.body[field] === 'string') teacher[field] = req.body[field].trim();
  }
  if (teacher.email === '') teacher.email = undefined;
  await teacher.save();
  return res.json(out(teacher.toObject()));
}));

app.delete('/api/admin/teachers/:id', auth, adminOnly, h(async (req, res) => {
  const deleted = await Teacher.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ message: 'Teacher not found' });
  return res.json({ ok: true });
}));

app.post('/api/admin/courses', auth, adminOnly, h(async (req, res) => {
  const code = clean(req.body.code);
  const title = clean(req.body.title);
  const department = clean(req.body.department);
  if (!code || !title || !department) return res.status(400).json({ message: 'Course code, title and department are required' });
  const course = await Course.create({ code, title, department });
  return res.status(201).json(out(course.toObject()));
}));

app.put('/api/admin/courses/:id', auth, adminOnly, h(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).json({ message: 'Course not found' });
  for (const field of ['code', 'title', 'department']) {
    if (typeof req.body[field] === 'string') course[field] = req.body[field].trim();
  }
  await course.save();
  return res.json(out(course.toObject()));
}));

app.delete('/api/admin/courses/:id', auth, adminOnly, h(async (req, res) => {
  const deleted = await Course.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ message: 'Course not found' });
  return res.json({ ok: true });
}));

app.post('/api/admin/departments', auth, adminOnly, h(async (req, res) => {
  const code = clean(req.body.code);
  const name = clean(req.body.name);
  if (!code || !name) return res.status(400).json({ message: 'Department code and name are required' });
  if (await Department.findOne({ code })) return res.status(409).json({ message: 'Department code already exists' });
  const dept = await Department.create({ code, name, short: clean(req.body.short) || `Dept. of ${code}` });
  return res.status(201).json(out(dept.toObject()));
}));

app.get('/api/admin/broadcasts', auth, adminOnly, h(async (req, res) => {
  res.json(out(await Broadcast.find().lean()));
}));

app.post('/api/admin/broadcasts', auth, adminOnly, h(async (req, res) => {
  const title = clean(req.body.title);
  const message = clean(req.body.message);
  if (!title || !message) return res.status(400).json({ message: 'Broadcast title and message are required' });
  const broadcast = await Broadcast.create({
    title, message,
    type: ['info', 'warning', 'success'].includes(req.body.type) ? req.body.type : 'info',
    isActive: req.body.isActive !== false,
  });
  return res.status(201).json(out(broadcast.toObject()));
}));

app.put('/api/admin/broadcasts/:id', auth, adminOnly, h(async (req, res) => {
  const broadcast = await Broadcast.findById(req.params.id);
  if (!broadcast) return res.status(404).json({ message: 'Broadcast not found' });
  if (typeof req.body.title === 'string') broadcast.title = req.body.title.trim();
  if (typeof req.body.message === 'string') broadcast.message = req.body.message.trim();
  if (typeof req.body.isActive === 'boolean') broadcast.isActive = req.body.isActive;
  await broadcast.save();
  return res.json(out(broadcast.toObject()));
}));

app.delete('/api/admin/broadcasts/:id', auth, adminOnly, h(async (req, res) => {
  const deleted = await Broadcast.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ message: 'Broadcast not found' });
  return res.json({ ok: true });
}));

app.get('/api/admin/users', auth, adminOnly, h(async (req, res) => {
  const users = await User.find().lean();
  res.json(users.map(publicUser));
}));

app.put('/api/admin/users/:id/role', auth, adminOnly, h(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (!['student', 'admin'].includes(req.body.role)) return res.status(400).json({ message: 'Role must be student or admin' });
  user.role = req.body.role;
  await user.save();
  return res.json(publicUser(user));
}));

// ---------- AI features (Gemini) ----------
// AI only ever ADDS or UPDATES records here — nothing is deleted, and a
// teacher is auto-added only when Gemini verifies them on the official
// university website with high confidence. Anything less certain becomes
// a request for the admin to verify manually.

// In-memory rate limit for the public AI endpoint: 10 requests/hour/IP.
const aiRateLimit = new Map();
function aiRateLimited(req) {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const hits = (aiRateLimit.get(ip) || []).filter((t) => now - t < 60 * 60 * 1000);
  if (hits.length >= 10) return true;
  hits.push(now);
  aiRateLimit.set(ip, hits);
  return false;
}

app.post('/api/ai/find-teacher', h(async (req, res) => {
  const name = clean(req.body.name);
  const department = clean(req.body.department);
  if (name.length < 3 || name.length > 100 || !department || department.length > 50) {
    return res.status(400).json({ message: 'Teacher name (at least 3 characters) and department are required' });
  }
  if (aiRateLimited(req)) {
    return res.status(429).json({ message: 'Too many AI searches from your connection. Please wait a while, or send a manual request.' });
  }

  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const existing = await Teacher.findOne({ department, name: { $regex: `^${escaped}$`, $options: 'i' } }).lean();
  if (existing) return res.json({ status: 'exists', teacher: out(existing) });

  const user = await optionalUser(req);
  let result;
  let searchResults;
  try {
    searchResults = await exaSearchOfficial(`${name} ${department} faculty ${UNIV_NAME}`, 5);
    if (!searchResults.length) {
      return res.json({
        status: 'not-found',
        message: 'AI could not verify this teacher on the official website. You can send a manual request instead.',
      });
    }
    result = await geminiGenerate(
      `Below are pages from the official website of ${UNIV_NAME} (${UNIV_DOMAIN}). ` +
        `Find the teacher named "${name}" in the ${department} department using ONLY these pages.\n\n` +
        formatSources(searchResults) +
        '\n\nReply with ONLY a JSON object: {"found":true,"name":"...","designation":"...","email":"...","sourceUrl":"...","confidence":"high|medium|low"}. ' +
        'sourceUrl must be copied exactly from one of the URLs above. ' +
        'Use confidence "high" only when the exact name and designation appear in the page text. ' +
        'If the teacher is not in these pages, reply {"found":false}.',
    );
  } catch (err) {
    return aiError(res, err);
  }

  const parsed = parseJsonLoose(result.text);
  if (!parsed || !parsed.found) {
    return res.json({
      status: 'not-found',
      message: 'AI could not verify this teacher on the official website. You can send a manual request instead.',
    });
  }

  const foundName = clean(parsed.name) || name;
  const designation = clean(parsed.designation);
  const email = clean(parsed.email);
  const sourceUrl = clean(parsed.sourceUrl);
  const confidence = clean(parsed.confidence).toLowerCase();
  const verifiedOnOfficialSite = isUnivUrl(sourceUrl) && searchResults.some((r) => r.url === sourceUrl);

  if (confidence === 'high' && verifiedOnOfficialSite) {
    const doc = { name: foundName, designation, department };
    if (email) doc.email = email;
    const teacher = await Teacher.create(doc);
    return res.json({ status: 'added', teacher: out(teacher.toObject()), sourceUrl });
  }

  await Request.create({
    userId: user?.id || 'guest',
    userName: user?.name || 'Guest (AI search)',
    userEmail: user?.email || '',
    type: 'teacher-add',
    title: `Add teacher: ${name} (${department})`,
    details:
      `AI search found a possible match that needs admin verification before adding.\n` +
      `Name: ${foundName}\nDesignation: ${designation || '(unknown)'}\nEmail: ${email || '(unknown)'}\n` +
      `Department: ${department}\nSource: ${sourceUrl || '(none given)'}\nConfidence: ${confidence || '(unknown)'}`,
    status: 'pending',
  });
  return res.json({
    status: 'pending-verification',
    message: 'We found a possible match but it needs admin verification first. Your request has been sent.',
  });
}));

app.post('/api/admin/ai/refresh', auth, adminOnly, h(async (req, res) => {
  const department = clean(req.body.department);
  const kind = clean(req.body.kind);
  if (!department || !['teachers', 'courses'].includes(kind)) {
    return res.status(400).json({ message: 'Department and kind (teachers or courses) are required' });
  }
  const dept = await Department.findOne({ code: department }).lean();
  const deptName = dept?.name || department;

  let result;
  try {
    const query = kind === 'teachers'
      ? `${deptName} department faculty teachers list ${UNIV_NAME}`
      : `${deptName} department curriculum course list ${UNIV_NAME}`;
    const searchResults = await exaSearchOfficial(query, 8);
    if (!searchResults.length) {
      return res.status(502).json({ message: 'AI search found no official pages for this department. Nothing was changed.' });
    }
    const prompt = kind === 'teachers'
      ? `Below are pages from ${UNIV_DOMAIN}, the official website of ${UNIV_NAME}. ` +
        `Extract the current faculty/teacher list of the ${deptName} department using ONLY these pages.\n\n` +
        formatSources(searchResults) +
        '\n\nReply with ONLY a JSON array [{"name":"...","designation":"...","email":""}] including every teacher named in the pages. Do not invent anyone.'
      : `Below are pages from ${UNIV_DOMAIN}, the official website of ${UNIV_NAME}. ` +
        `Extract the course list / curriculum of the ${deptName} department using ONLY these pages.\n\n` +
        formatSources(searchResults) +
        '\n\nReply with ONLY a JSON array [{"code":"...","title":"..."}] including every course named in the pages. Do not invent any course.';
    result = await geminiGenerate(prompt);
  } catch (err) {
    return aiError(res, err);
  }
  const parsed = parseJsonLoose(result.text);
  if (!Array.isArray(parsed)) {
    return res.status(502).json({ message: 'AI returned an unreadable response. Nothing was changed — please try again.' });
  }
  const entries = parsed.slice(0, 300);
  let added = 0;
  let updated = 0;
  let unchanged = 0;

  if (kind === 'teachers') {
    const existing = await Teacher.find({ department }).lean();
    const byName = new Map(existing.map((t) => [(t.name || '').trim().toLowerCase(), t]));
    for (const entry of entries) {
      const name = clean(entry?.name);
      if (!name) continue;
      const designation = clean(entry?.designation);
      const email = clean(entry?.email);
      const current = byName.get(name.toLowerCase());
      if (!current) {
        const doc = { name, designation, department };
        if (email) doc.email = email;
        const created = await Teacher.create(doc);
        byName.set(name.toLowerCase(), created.toObject());
        added += 1;
      } else {
        const changes = {};
        if (designation && designation !== (current.designation || '')) changes.designation = designation;
        if (email && email !== (current.email || '')) changes.email = email;
        if (Object.keys(changes).length) {
          await Teacher.updateOne({ _id: current._id }, { $set: changes });
          Object.assign(current, changes);
          updated += 1;
        } else {
          unchanged += 1;
        }
      }
    }
    const total = await Teacher.countDocuments({ department });
    return res.json({ kind, department, added, updated, unchanged, total });
  }

  const existing = await Course.find({ department }).lean();
  const byCode = new Map(existing.map((c) => [(c.code || '').trim().toUpperCase(), c]));
  for (const entry of entries) {
    const code = clean(entry?.code);
    const title = clean(entry?.title);
    if (!code || !title) continue;
    const current = byCode.get(code.toUpperCase());
    if (!current) {
      const created = await Course.create({ code, title, department });
      byCode.set(code.toUpperCase(), created.toObject());
      added += 1;
    } else if (title !== (current.title || '')) {
      await Course.updateOne({ _id: current._id }, { $set: { title } });
      current.title = title;
      updated += 1;
    } else {
      unchanged += 1;
    }
  }
  const total = await Course.countDocuments({ department });
  return res.json({ kind, department, added, updated, unchanged, total });
}));

// ---------- duplicate check ----------
// Finds likely duplicate teachers/courses (same department, similar name or
// code/title — e.g. added twice by AI refresh with a name variation).
// Read-only: it only reports groups; the admin decides what to remove.
const DUP_TITLES = new Set(['dr', 'prof', 'professor', 'mr', 'mrs', 'ms', 'miss', 'eng', 'engr', 'md', 'mohammad', 'mohammed', 'muhammad', 'mst', 'sri', 'shri']);
const dupTokens = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !DUP_TITLES.has(w));
const dupNorm = (s) => dupTokens(s).join(' ');
const dupCodeNorm = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

function dupJaccard(a, b) {
  const A = new Set(a);
  const B = new Set(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  A.forEach((w) => { if (B.has(w)) inter += 1; });
  return inter / (A.size + B.size - inter);
}

function dupLevenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (!m || !n) return Math.max(m, n);
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i += 1) {
    const cur = [i];
    for (let j = 1; j <= n; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

function dupSimilarTeachers(a, b) {
  const na = dupNorm(a.name);
  const nb = dupNorm(b.name);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const ta = dupTokens(a.name);
  const tb = dupTokens(b.name);
  if (dupJaccard(ta, tb) >= 0.75) return true;
  const setA = new Set(ta);
  const setB = new Set(tb);
  const subset = (x, y) => x.size >= 2 && [...x].every((w) => y.has(w));
  if (subset(setA, setB) || subset(setB, setA)) return true;
  const dist = dupLevenshtein(na, nb);
  return 1 - dist / Math.max(na.length, nb.length) >= 0.85;
}

function dupSimilarCourses(a, b) {
  if (dupCodeNorm(a.code) && dupCodeNorm(a.code) === dupCodeNorm(b.code)) return true;
  const ta = dupTokens(a.title);
  const tb = dupTokens(b.title);
  return ta.length >= 2 && tb.length >= 2 && dupJaccard(ta, tb) >= 0.8;
}

function dupGroups(items, similar) {
  const parent = items.map((_, i) => i);
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      if (items[i].department !== items[j].department) continue;
      if (similar(items[i], items[j])) parent[find(i)] = find(j);
    }
  }
  const byRoot = new Map();
  items.forEach((item, i) => {
    const root = find(i);
    if (!byRoot.has(root)) byRoot.set(root, []);
    byRoot.get(root).push(item);
  });
  return [...byRoot.values()].filter((g) => g.length > 1);
}

app.post('/api/admin/duplicates', auth, adminOnly, h(async (req, res) => {
  const kind = clean(req.body.kind);
  if (!['teachers', 'courses'].includes(kind)) {
    return res.status(400).json({ message: 'Kind must be teachers or courses' });
  }
  const items = kind === 'teachers' ? await Teacher.find().lean() : await Course.find().lean();
  const groups = dupGroups(items, kind === 'teachers' ? dupSimilarTeachers : dupSimilarCourses)
    .map((entries) => ({ department: entries[0].department, entries: entries.map(out) }))
    .sort((a, b) => b.entries.length - a.entries.length);
  return res.json({ kind, groupCount: groups.length, groups });
}));

app.post('/api/admin/ai/notification', auth, adminOnly, h(async (req, res) => {
  const note = clean(req.body.note);
  if (!note) return res.status(400).json({ message: 'Write a rough note first, then generate.' });
  let result;
  try {
    result = await geminiGenerate(
      'Write a short friendly announcement for students using the Premier University cover page generator website, ' +
        `based on this note: "${note}". Reply with ONLY a JSON object {"title":"...","message":"..."} — ` +
        'title max 8 words, message max 40 words, plain English.',
    );
  } catch (err) {
    return aiError(res, err);
  }
  const parsed = parseJsonLoose(result.text);
  const title = clean(parsed?.title);
  const message = clean(parsed?.message);
  if (!title || !message) {
    return res.status(502).json({ message: 'AI returned an unreadable response. Please try again.' });
  }
  return res.json({ title, message });
}));

app.use((req, res) => res.status(404).json({ message: 'Not found' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err && err.message === 'Origin not allowed by CORS') {
    return res.status(403).json({ message: 'Origin not allowed' });
  }
  // Body-parser errors (bad JSON / oversized body) are client errors.
  if (err && (err.type === 'entity.parse.failed' || err.type === 'entity.too.large')) {
    return res.status(400).json({ message: 'Invalid request body' });
  }
  console.error(err);
  return res.status(500).json({ message: 'Server error, please try again' });
});

// ---------- start ----------
async function start() {
  if (!MONGODB_URI) {
    console.error('MONGODB_URI is not set. Add your MongoDB Atlas connection string to the environment (Render → Environment, or backend/.env locally) and restart.');
    process.exit(1);
  }
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');
  await seedIfEmpty();
  app.listen(PORT, () => {
    console.log(`PUC Cover Page backend running at http://localhost:${PORT}`);
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
      console.log('Note: ADMIN_EMAIL / ADMIN_PASSWORD are not set — admin login is disabled until you set them.');
    }
  });
}

start().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
