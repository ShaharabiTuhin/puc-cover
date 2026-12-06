// PUC Cover Page (Premier University) — backend API
// Express + MongoDB (Mongoose). All user data lives in MongoDB Atlas, so
// redeploying or restarting this server (e.g. on Render) never wipes users,
// saved covers or requests — unlike the old data/db.json file store.
// Seed data (teachers / courses / departments) still lives in data/*.json and
// is imported into MongoDB automatically on the first run only.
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
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-me';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const MONGODB_URI = process.env.MONGODB_URI || '';

const readJson = (name) => JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8'));

// ---------- models ----------
const idField = { type: String, default: () => crypto.randomUUID() };

const User = mongoose.model('User', new mongoose.Schema({
  _id: idField,
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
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
  const existingCourses = await Course.find({}, 'department code').lean();
  const courseKey = (c) => `${c.department}|${(c.code || '').trim().toUpperCase()}`;
  const knownCourses = new Set(existingCourses.map(courseKey));
  const newCourses = rows.filter((c) => !knownCourses.has(courseKey(c)));
  if (newCourses.length) {
    await Course.insertMany(newCourses);
    console.log(`Added ${newCourses.length} courses from data/courses.json`);
  }

  if ((await Department.countDocuments()) === 0) {
    await Department.insertMany(readJson('departments.json'));
    console.log('Seeded departments from data/departments.json');
  }
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// ---------- helpers ----------
const publicUser = (u) => ({
  id: u.id || u._id, name: u.name, email: u.email, role: u.role,
  studentId: u.studentId || '', contactNo: u.contactNo || '', department: u.department || '',
  semester: u.semester || '', section: u.section || '', batch: u.batch || '',
  group: u.group || '', sessionTerm: u.sessionTerm || '', sessionYear: u.sessionYear || '',
});

function sign(user) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
}

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ message: 'Login required' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    return next();
  } catch {
    return res.status(401).json({ message: 'Session expired, please log in again' });
  }
}

function adminOnly(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Admin access only' });
  return next();
}

const clean = (v) => (typeof v === 'string' ? v.trim() : '');

// Wrap async handlers so a database error becomes a clean 500, not a hang.
const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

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
  res.json(out(await Broadcast.find({ isActive: true }).lean()));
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
  if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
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
  return res.status(201).json({ token: sign({ id: user._id, email: user.email, role: user.role }), user: publicUser(user) });
}));

app.post('/api/auth/login', h(async (req, res) => {
  const email = clean(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  // Admin login comes only from backend/.env — never hard-coded.
  if (ADMIN_EMAIL && ADMIN_PASSWORD && email === ADMIN_EMAIL) {
    if (password !== ADMIN_PASSWORD) return res.status(401).json({ message: 'Wrong password' });
    const adminUser = { id: 'admin', name: 'PUC Cover Admin', email: ADMIN_EMAIL, role: 'admin' };
    return res.json({ token: sign(adminUser), user: { ...adminUser, studentId: '', contactNo: '', department: '', semester: '', section: '', batch: '', group: '', sessionTerm: '', sessionYear: '' } });
  }

  const user = await User.findOne({ email });
  if (!user) return res.status(401).json({ message: 'No account found with this email' });
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).json({ message: 'Wrong password' });
  return res.json({ token: sign({ id: user._id, email: user.email, role: user.role }), user: publicUser(user) });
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
  const cover = await Cover.create({
    userId: req.user.id,
    type: clean(req.body.type) || 'assignment',
    status: req.body.status === 'draft' ? 'draft' : 'completed',
    data: typeof req.body.data === 'object' && req.body.data ? req.body.data : {},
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
  if (!['suggestion', 'update'].includes(type)) return res.status(400).json({ message: 'Choose a suggestion or update request' });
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

app.use((req, res) => res.status(404).json({ message: 'Not found' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Server error, please try again' });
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
