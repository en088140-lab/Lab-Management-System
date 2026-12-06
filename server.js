'use strict';
const path = require('path'), fs = require('fs');
const express = require('express'), bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken');
const { DatabaseSync } = require('node:sqlite');

const PORT = process.env.PORT || 3000;
const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'];
const DATES = { Sun: '1 Nov', Mon: '2 Nov', Tue: '3 Nov', Wed: '4 Nov', Thu: '5 Nov' };
const TIMES = ['8:00 - 10:00', '10:00 - 12:00', '12:00 - 2:00', '2:00 - 4:00'];
const COURSES = ['CS201 Lab', 'IS210 Lab', 'CS120 Lab', 'CS305 Lab', 'PH101 Lab', 'MA110 Tutorial'];

fs.mkdirSync(path.join(__dirname, 'data'), { recursive: true });
const db = new DatabaseSync(path.join(__dirname, 'data', 'labsync.db'));
db.exec(`
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, role TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Active', pass_hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS spaces(id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL, building TEXT NOT NULL, floor INTEGER NOT NULL DEFAULT 0, seats INTEGER NOT NULL, description TEXT DEFAULT '', equipment TEXT DEFAULT '[]', status TEXT DEFAULT 'Active');
CREATE TABLE IF NOT EXISTS bookings(id INTEGER PRIMARY KEY, space_id TEXT NOT NULL REFERENCES spaces(id), day TEXT NOT NULL, time TEXT NOT NULL, purpose TEXT, status TEXT NOT NULL DEFAULT 'Pending', reason TEXT DEFAULT '', notes TEXT DEFAULT '', requester_id INTEGER NOT NULL REFERENCES users(id), created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS notifications(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), type TEXT NOT NULL DEFAULT 'Decision', title TEXT NOT NULL, message TEXT NOT NULL, is_read INTEGER NOT NULL DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY, type TEXT NOT NULL, space_id TEXT NOT NULL REFERENCES spaces(id), equipment TEXT DEFAULT '', description TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Reported', reporter_id INTEGER NOT NULL REFERENCES users(id), created_at TEXT DEFAULT CURRENT_TIMESTAMP);
`);

function seed() {
  if (db.prepare('SELECT COUNT(*) n FROM users').get().n) return;
  const hash = bcrypt.hashSync('labsync123', 10);
  const u = db.prepare('INSERT INTO users(email,role,status,pass_hash) VALUES(?,?,?,?)');
  [['student1@university.edu', 'Student'], ['student2@university.edu', 'Student', 'Deactivated'], ['staff1@university.edu', 'Faculty Staff'], ['staff2@university.edu', 'Faculty Staff'], ['admin1@university.edu', 'Administrator'], ['tech1@university.edu', 'Technician']]
    .forEach(([e, r, s]) => u.run(e, r, s || 'Active', hash));
  const sp = db.prepare('INSERT INTO spaces(id,name,type,building,floor,seats,description,equipment) VALUES(?,?,?,?,?,?,?,?)');
  [['lab1', 'Laboratory 1', 'Lab', 'Building A', 1, 40, 'Computer lab for practical sessions.', ['PC x40', 'Projector x1']],
   ['lab2', 'Laboratory 2', 'Lab', 'Building A', 2, 32, 'Computer lab for practical sessions.', ['PC x32', 'Projector x1']],
   ['lab3', 'Laboratory 3', 'Lab', 'Building B', 1, 30, 'Computer lab for practical sessions.', ['PC x30', 'Projector x1']],
   ['hall1', 'Lecture Hall 1', 'Lecture hall', 'Building A', 0, 250, 'Tiered hall for large classes.', ['Projector x2', 'Sound system x1']],
   ['hall3', 'Lecture Hall 3', 'Lecture hall', 'Building B', 0, 180, 'Tiered hall for large classes.', ['Projector x2', 'Microphone x2']],
   ['hall2', 'Hall 2', 'Hall', 'Building C', 1, 60, 'Hall for classes and meetings.', ['Projector x1', 'Whiteboard x2']],
   ['hall5', 'Hall 5', 'Hall', 'Building C', 2, 45, 'Hall for classes and meetings.', ['Projector x1']]]
    .forEach(([id, n, t, b, f, s, d, e]) => sp.run(id, n, t, b, f, s, d, JSON.stringify(e)));
  const uid = e => db.prepare('SELECT id FROM users WHERE email=?').get(e).id;
  const bk = db.prepare('INSERT INTO bookings(space_id,day,time,purpose,status,reason,requester_id) VALUES(?,?,?,?,?,?,?)');
  bk.run('lab3', 'Tue', '10:00 - 12:00', 'Extra session', 'Pending', '', uid('staff1@university.edu'));
  bk.run('lab1', 'Wed', '2:00 - 4:00', 'Make-up', 'Pending', '', uid('staff2@university.edu'));
  const rp = db.prepare('INSERT INTO reports(type,space_id,equipment,description,status,reporter_id) VALUES(?,?,?,?,?,?)');
  rp.run('fault', 'lab3', 'Projector', 'No signal', 'In progress', uid('staff1@university.edu'));
  rp.run('fault', 'lab2', 'PC 7', 'Does not start', 'Reported', uid('staff2@university.edu'));
  rp.run('fault', 'lab1', 'PC 14', 'Keyboard keys stuck', 'Resolved', uid('staff1@university.edu'));
  rp.run('clash', 'lab1', '', 'Two classes at the same time, Wed 2:00 - 4:00', 'Reported', uid('staff1@university.edu'));
}
seed();

// ---------- helpers ----------
const hashStr = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const slotKey = (d, t) => `${d}|${t}`;
function timetable(spaceId) {
  const map = {};
  DAYS.forEach(d => TIMES.forEach(t => {
    const h = hashStr(spaceId + d + t);
    map[slotKey(d, t)] = h % 10 < 3 ? { status: 'locked', title: COURSES[h % COURSES.length], sub: 'Timetable' } : { status: 'free', title: 'Free' };
  }));
  return map;
}
function schedule(spaceId) {
  const map = timetable(spaceId);
  db.prepare("SELECT b.*, u.email FROM bookings b JOIN users u ON u.id=b.requester_id WHERE b.space_id=? AND b.status IN ('Pending','Approved','Started')").all(spaceId).forEach(b => {
    map[slotKey(b.day, b.time)] = b.status === 'Pending' ? { status: 'pending', title: 'Pending', sub: 'Awaiting approval' } : { status: 'booked', title: 'Booked', sub: 'Reserved' };
  });
  return map;
}
const spaceOut = r => ({ id: r.id, name: r.name, type: r.type, building: r.building, floor: r.floor, seats: r.seats, description: r.description, equipment: JSON.parse(r.equipment || '[]'), status: r.status, freeSlots: Object.values(schedule(r.id)).filter(s => s.status === 'free').length });
const bookingOut = r => ({ id: String(r.id), spaceId: r.space_id, day: r.day, date: DATES[r.day], time: r.time, purpose: r.purpose, status: r.status, reason: r.reason, notes: r.notes, requester: r.email });
const notificationOut = r => ({ id: String(r.id), type: r.type, title: r.title, message: r.message, read: !!r.is_read, created: r.created_at, time: new Date(r.created_at + 'Z').toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) });
const reportOut = r => ({ id: String(r.id), kind: r.type, type: r.type === 'fault' ? 'Faulty equipment' : 'Timetable clash', spaceId: r.space_id, equipment: r.equipment, description: r.description, status: r.status, by: r.email, created: r.created_at, date: String(r.created_at).slice(5, 10) });
const bad = (res, code, msg) => res.status(code).json({ error: msg });
const clean = v => String(v ?? '').trim();

// ---------- app ----------
const app = express();
app.use(express.json({ limit: '100kb' }));
app.use((req, res, next) => { res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer' }); next(); });

const attempts = new Map();
app.post('/api/login', (req, res) => {
  const ip = req.ip, now = Date.now(), a = (attempts.get(ip) || []).filter(t => now - t < 60000);
  if (a.length >= 10) return bad(res, 429, 'Too many attempts. Try again in a minute.');
  attempts.set(ip, [...a, now]);
  const email = clean(req.body.email).toLowerCase();
  const u = db.prepare('SELECT * FROM users WHERE email=?').get(email);
  if (!u || !bcrypt.compareSync(String(req.body.password || ''), u.pass_hash)) return bad(res, 401, 'Incorrect email or password.');
  if (u.status !== 'Active') return bad(res, 403, 'This account is deactivated. Contact the administrator.');
  res.json({ token: jwt.sign({ id: u.id }, SECRET, { expiresIn: '8h' }), user: { id: u.id, email: u.email, role: u.role } });
});

const auth = (req, res, next) => {
  try {
    const { id } = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET);
    const u = db.prepare('SELECT id,email,role,status FROM users WHERE id=?').get(id);
    if (!u || u.status !== 'Active') return bad(res, 401, 'Session expired.');
    req.user = u; next();
  } catch { bad(res, 401, 'Please sign in.'); }
};
const allow = (...roles) => (req, res, next) => roles.includes(req.user.role) ? next() : bad(res, 403, `Not allowed for ${req.user.role}.`);
const api = express.Router(); api.use(auth); app.use('/api', api);

api.get('/me', (req, res) => res.json(req.user));

// one call that returns everything the signed-in role may see (the client polls it to stay in sync)
api.get('/bootstrap', (req, res) => {
  const r = req.user.role, out = { spaces: db.prepare('SELECT * FROM spaces ORDER BY name').all().map(spaceOut), bookings: [], reports: [], users: [], notifications: [] };
  out.notifications = db.prepare('SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC').all(req.user.id).map(notificationOut);
  if (r === 'Faculty Staff' || r === 'Administrator') {
    const own = r === 'Faculty Staff';
    out.bookings = db.prepare(`SELECT b.*, u.email FROM bookings b JOIN users u ON u.id=b.requester_id ${own ? 'WHERE b.requester_id=?' : ''} ORDER BY b.id DESC`).all(...(own ? [req.user.id] : [])).map(bookingOut);
  }
  if (r !== 'Student') {
    const where = r === 'Faculty Staff' ? 'WHERE r.reporter_id=?' : r === 'Technician' ? "WHERE r.type='fault'" : '';
    out.reports = db.prepare(`SELECT r.*, u.email FROM reports r JOIN users u ON u.id=r.reporter_id ${where} ORDER BY r.id DESC`).all(...(r === 'Faculty Staff' ? [req.user.id] : [])).map(reportOut);
  }
  if (r === 'Administrator') out.users = db.prepare('SELECT id,email,role,status FROM users ORDER BY id').all().map(u => ({ ...u, id: String(u.id) }));
  res.json(out);
});

api.get('/spaces/:id/schedule', (req, res) => {
  if (!db.prepare('SELECT 1 FROM spaces WHERE id=?').get(req.params.id)) return bad(res, 404, 'Space not found.');
  res.json(schedule(req.params.id));
});

// ----- spaces (administrator) -----
function spaceBody(b) {
  const v = { name: clean(b.name), type: clean(b.type), building: clean(b.building), floor: parseInt(b.floor, 10), seats: parseInt(b.seats, 10), description: clean(b.description).slice(0, 500), equipment: (Array.isArray(b.equipment) ? b.equipment : []).map(clean).filter(Boolean).slice(0, 30) };
  if (!v.name || !v.type || !v.building) return { error: 'Name, type and building are required.' };
  if (!(v.seats > 0) || !(v.floor >= 0)) return { error: 'Seats must be positive and floor cannot be negative.' };
  return { v };
}
api.post('/spaces', allow('Administrator'), (req, res) => {
  const { v, error } = spaceBody(req.body); if (error) return bad(res, 400, error);
  const id = 'sp' + Date.now().toString(36);
  db.prepare('INSERT INTO spaces(id,name,type,building,floor,seats,description,equipment) VALUES(?,?,?,?,?,?,?,?)').run(id, v.name, v.type, v.building, v.floor, v.seats, v.description, JSON.stringify(v.equipment));
  res.status(201).json(spaceOut(db.prepare('SELECT * FROM spaces WHERE id=?').get(id)));
});
api.put('/spaces/:id', allow('Administrator'), (req, res) => {
  const { v, error } = spaceBody(req.body); if (error) return bad(res, 400, error);
  const r = db.prepare('UPDATE spaces SET name=?,type=?,building=?,floor=?,seats=?,description=?,equipment=? WHERE id=?').run(v.name, v.type, v.building, v.floor, v.seats, v.description, JSON.stringify(v.equipment), req.params.id);
  if (!r.changes) return bad(res, 404, 'Space not found.');
  res.json(spaceOut(db.prepare('SELECT * FROM spaces WHERE id=?').get(req.params.id)));
});


api.patch('/notifications/read-all', (req, res) => {
  db.prepare('UPDATE notifications SET is_read=1 WHERE user_id=?').run(req.user.id);
  res.json({ ok: true });
});
api.patch('/notifications/:id/read', (req, res) => {
  db.prepare('UPDATE notifications SET is_read=1 WHERE id=? AND user_id=?').run(req.params.id, req.user.id);
  res.json({ ok: true });
});

// ----- bookings -----
api.post('/bookings', allow('Faculty Staff'), (req, res) => {
  const { spaceId, day, time } = req.body, slot = schedule(clean(spaceId))[slotKey(day, time)];
  if (!slot) return bad(res, 400, 'Unknown space or slot.');
  if (slot.status !== 'free') return bad(res, 409, 'This slot is no longer available.');
  const r = db.prepare('INSERT INTO bookings(space_id,day,time,purpose,notes,requester_id) VALUES(?,?,?,?,?,?)').run(spaceId, day, time, clean(req.body.purpose) || 'Extra session', clean(req.body.notes).slice(0, 300), req.user.id);
  res.status(201).json({ id: String(r.lastInsertRowid) });
});
api.patch('/bookings/:id', allow('Faculty Staff'), (req, res) => {
  const b = db.prepare('SELECT * FROM bookings WHERE id=? AND requester_id=?').get(req.params.id, req.user.id);
  if (!b || !['Pending', 'Approved'].includes(b.status)) return bad(res, 404, 'Booking not found or can no longer be changed.');
  if (req.body.cancel) db.prepare("UPDATE bookings SET status='Cancelled' WHERE id=?").run(b.id);
  else if (req.body.restore) db.prepare('UPDATE bookings SET status=? WHERE id=?').run(clean(req.body.restore) === 'Approved' ? 'Approved' : 'Pending', b.id);
  else {
    const spaceId = clean(req.body.spaceId ?? b.space_id);
    const day = clean(req.body.day ?? b.day);
    const time = clean(req.body.time ?? b.time);
    const purpose = clean(req.body.purpose ?? b.purpose).slice(0, 120);
    const notes = clean(req.body.notes ?? b.notes).slice(0, 300);
    const reason = clean(req.body.reason ?? b.reason).slice(0, 300);
    if (!db.prepare("SELECT id FROM spaces WHERE id=? AND status='Active'").get(spaceId)) return bad(res, 400, 'Please choose an active laboratory or room.');
    if (!DAYS.includes(day) || !TIMES.includes(time)) return bad(res, 400, 'Please choose a valid day and time slot.');
    if (!purpose) return bad(res, 400, 'Booking purpose is required.');
    const changedSlot = spaceId !== b.space_id || day !== b.day || time !== b.time;
    if (changedSlot) {
      const baseSlot = timetable(spaceId)[slotKey(day, time)];
      if (!baseSlot || baseSlot.status !== 'free') return bad(res, 409, 'This slot conflicts with the official timetable. Please choose another slot.');
      const clash = db.prepare("SELECT id FROM bookings WHERE space_id=? AND day=? AND time=? AND status IN ('Pending','Approved','Started') AND id<>?").get(spaceId, day, time, b.id);
      if (clash) return bad(res, 409, 'This slot has already been reserved. Please choose another slot.');
    }
    db.prepare('UPDATE bookings SET space_id=?, day=?, time=?, purpose=?, notes=?, reason=? WHERE id=?').run(spaceId, day, time, purpose, notes, reason, b.id);
  }
  res.json({ ok: true });
});
api.post('/bookings/:id/restore', allow('Faculty Staff'), (req, res) => {
  const r = db.prepare("UPDATE bookings SET status=? WHERE id=? AND requester_id=? AND status='Cancelled'").run(clean(req.body.status) === 'Approved' ? 'Approved' : 'Pending', req.params.id, req.user.id);
  r.changes ? res.json({ ok: true }) : bad(res, 404, 'Nothing to restore.');
});
api.post('/bookings/:id/decision', allow('Administrator'), (req, res) => {
  const status = req.body.status === 'Approved' ? 'Approved' : req.body.status === 'Rejected' ? 'Rejected' : null, reason = clean(req.body.reason);
  if (!status) return bad(res, 400, 'Invalid decision.');
  if (status === 'Rejected' && !reason) return bad(res, 400, 'A reason is required when rejecting.');
  const booking = db.prepare('SELECT b.*, s.name AS space_name FROM bookings b JOIN spaces s ON s.id=b.space_id WHERE b.id=?').get(req.params.id);
  if (!booking || booking.status !== 'Pending') return bad(res, 404, 'Request not found or already decided.');
  const update = db.prepare("UPDATE bookings SET status=?, reason=? WHERE id=? AND status='Pending'").run(status, reason, req.params.id);
  if (!update.changes) return bad(res, 404, 'Request not found or already decided.');
  const title = status === 'Approved' ? 'Booking approved' : 'Booking rejected';
  const message = status === 'Approved'
    ? `Your booking request for ${booking.space_name}, ${booking.day} ${booking.time} was approved.`
    : `Your booking request for ${booking.space_name}, ${booking.day} ${booking.time} was rejected. Reason: ${reason}`;
  db.prepare('INSERT INTO notifications(user_id,type,title,message) VALUES(?,?,?,?)').run(booking.requester_id, 'Decision', title, message);
  res.json({ ok: true });
});

// ----- reports / faults -----
api.post('/reports', allow('Faculty Staff'), (req, res) => {
  const type = req.body.kind === 'fault' ? 'fault' : 'clash', description = clean(req.body.description);
  if (description.length < 6) return bad(res, 400, 'Please add a little more detail.');
  if (!db.prepare('SELECT 1 FROM spaces WHERE id=?').get(clean(req.body.spaceId))) return bad(res, 400, 'Unknown space.');
  db.prepare('INSERT INTO reports(type,space_id,equipment,description,reporter_id) VALUES(?,?,?,?,?)').run(type, req.body.spaceId, clean(req.body.equipment), description.slice(0, 500), req.user.id);
  res.status(201).json({ ok: true });
});
api.patch('/reports/:id', allow('Technician', 'Administrator'), (req, res) => {
  const status = clean(req.body.status), r = db.prepare('SELECT * FROM reports WHERE id=?').get(req.params.id);
  if (!r) return bad(res, 404, 'Report not found.');
  if (!['Reported', 'In progress', 'Resolved', 'Cancelled'].includes(status)) return bad(res, 400, 'Invalid status.');
  if (req.user.role === 'Technician' && r.type !== 'fault') return bad(res, 403, 'Technicians handle equipment faults only.');
  db.prepare('UPDATE reports SET status=? WHERE id=?').run(status, r.id);
  res.json({ ok: true });
});

// ----- users (administrator) -----
api.post('/users', allow('Administrator'), (req, res) => {
  const email = clean(req.body.email).toLowerCase(), role = clean(req.body.role);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !['Student', 'Faculty Staff', 'Administrator', 'Technician'].includes(role)) return bad(res, 400, 'Enter a valid email and role.');
  if (db.prepare('SELECT 1 FROM users WHERE email=?').get(email)) return bad(res, 409, 'This email already exists.');
  db.prepare('INSERT INTO users(email,role,pass_hash) VALUES(?,?,?)').run(email, role, bcrypt.hashSync('labsync123', 10));
  res.status(201).json({ ok: true });
});
api.patch('/users/:id', allow('Administrator'), (req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE id=?').get(req.params.id); if (!u) return bad(res, 404, 'User not found.');
  if (u.id === req.user.id && req.body.status === 'Deactivated') return bad(res, 400, 'You cannot deactivate your own account.');
  db.prepare('UPDATE users SET status=?, role=? WHERE id=?').run(['Active', 'Deactivated'].includes(req.body.status) ? req.body.status : u.status, ['Student', 'Faculty Staff', 'Administrator', 'Technician'].includes(req.body.role) ? req.body.role : u.role, u.id);
  res.json({ ok: true });
});

api.use((req, res) => bad(res, 404, 'Not found.'));
app.use(express.static(path.join(__dirname, 'public')));
app.use((err, req, res, next) => { console.error(err); bad(res, 500, 'Something went wrong.'); });
app.listen(PORT, () => console.log(`LabSync running at http://localhost:${PORT}`));
