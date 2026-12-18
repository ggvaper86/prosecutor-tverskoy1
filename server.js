import express from 'express';
import cookieParser from 'cookie-parser';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const PASS = process.env.ADMIN_PASSWORD || 'Tverskoy2026';
const SECRET = process.env.SESSION_SECRET || crypto.randomBytes(24).toString('hex');
const DATA_PATH = process.env.DATA_PATH || path.join(__dirname, 'data.json');
const raw = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed.json'), 'utf8'));
fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });

const nid = () => crypto.randomBytes(6).toString('hex');
const buildSeed = () => ({
  ...raw.meta,
  theory: raw.theory.map((t, i) => ({
    id: nid(), points: i < 12 ? 1 : i < 28 ? 2 : 3, text: t[0], basis: t[6],
    options: [1, 2, 3, 4].map(n => ({ id: nid(), text: t[n], correct: t[5] === n }))
  })),
  open: raw.open.map(o => ({ id: nid(), points: 5, text: o[0], model: o[1], criteria: o[2], basis: o[3] })),
  situations: raw.situations.map(s => ({ id: nid(), points: 10, title: s[0], text: s[1], model: s[2], criteria: s[3], basis: s[4] }))
});

function readStore() {
  try { return JSON.parse(fs.readFileSync(DATA_PATH, 'utf8')); }
  catch { return { settings: null, submissions: [] }; }
}
let store = readStore();
function writeStore() {
  const tmp = `${DATA_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmp, DATA_PATH);
}
function getCfg() {
  if (!store.settings) { store.settings = buildSeed(); writeStore(); }
  return store.settings;
}
function setCfg(config) { store.settings = config; writeStore(); }

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((q, r, next) => {
  r.setHeader('X-Content-Type-Options', 'nosniff');
  r.setHeader('X-Frame-Options', 'SAMEORIGIN');
  r.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  r.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

const eq = (a, b) => { const A = Buffer.from(String(a)); const B = Buffer.from(String(b)); return A.length === B.length && crypto.timingSafeEqual(A, B); };
const tok = () => { const e = String(Date.now() + 432e5); return `${e}.${crypto.createHmac('sha256', SECRET).update(e).digest('hex')}`; };
const good = token => { const [e, s] = String(token || '').split('.'); if (!e || !s) return false; return eq(s, crypto.createHmac('sha256', SECRET).update(e).digest('hex')) && Number(e) > Date.now(); };
const admin = (q, r, next) => good(q.cookies?.sid) ? next() : r.status(401).json({ error: 'auth' });
const pub = c => ({ ...c, theory: c.theory.map(({ options, ...q }) => ({ ...q, options: options.map(({ correct, ...o }) => o) })), open: c.open.map(({ model, criteria, basis, ...q }) => q), situations: c.situations.map(({ model, criteria, basis, ...q }) => q) });
const verdict = t => t >= 205 ? 'Отличный уровень' : t >= 180 ? 'Хороший уровень' : t >= 150 ? 'Удовлетворительный уровень' : t >= 115 ? 'Недостаточный уровень' : 'Не пройдено';
const sum = (items, key) => items.reduce((total, item) => total + (Number(item[key]) || 0), 0);

let fails = 0; let blockedUntil = 0;
app.post('/api/login', (q, r) => {
  if (Date.now() < blockedUntil) return r.status(429).json({ error: 'too_many' });
  if (!eq(q.body?.password || '', PASS)) { if (++fails >= 5) { blockedUntil = Date.now() + 60000; fails = 0; } return r.status(401).json({ error: 'bad' }); }
  fails = 0;
  r.cookie('sid', tok(), { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', maxAge: 432e5 });
  r.json({ ok: true });
});
app.post('/api/logout', (q, r) => { r.clearCookie('sid'); r.json({ ok: true }); });

app.get('/api/config', (q, r) => r.json(pub(getCfg())));
app.get('/api/admin/config', admin, (q, r) => r.json(getCfg()));
app.put('/api/admin/config', admin, (q, r) => { const c = q.body || {}; if (!Array.isArray(c.theory) || !Array.isArray(c.open) || !Array.isArray(c.situations)) return r.status(400).json({ error: 'invalid_config' }); setCfg(c); r.json({ ok: true }); });

app.post('/api/submit', (q, r) => {
  const b = q.body || {}; const c = getCfg();
  if (!b.personal?.fio || !b.personal?.nick || !String(b.appeal || '').trim()) return r.status(400).json({ error: 'incomplete' });
  const scores = {}; let theoryScore = 0;
  for (const x of c.theory) { const correct = x.options.find(o => o.correct); if (correct && b.answers?.[x.id] === correct.id) { scores[x.id] = x.points; theoryScore += x.points; } else scores[x.id] = 0; }
  const maxTheory = sum(c.theory, 'points'); const maxOpen = sum(c.open, 'points'); const maxSit = sum(c.situations, 'points');
  const number = store.submissions.reduce((max, s) => Math.max(max, Number(String(s.code || '').split('-').pop()) || 0), 0) + 1;
  const code = `ТВР-2026-${String(number).padStart(4, '0')}`;
  const submission = { id: crypto.randomUUID(), code, personal: b.personal, answers: b.answers || {}, openAns: b.openAns || {}, sits: b.sits || {}, appeal: b.appeal, scores, theoryScore, openScore: 0, sitScore: 0, total: theoryScore, status: 'pending', comment: '', created: Date.now(), maxTheory, maxOpen, maxSit, max: maxTheory + maxOpen + maxSit };
  store.submissions.push(submission); writeStore(); r.json({ code });
});

app.get('/api/status/:code', (q, r) => { const s = store.submissions.find(x => x.code === String(q.params.code).toUpperCase()); if (!s) return r.status(404).json({ error: 'none' }); r.json({ nick: s.personal.nick, status: s.status, total: s.total, max: s.max, verdict: verdict(s.total), comment: s.comment }); });
app.get('/api/admin/subs', admin, (q, r) => r.json([...store.submissions].sort((a, b) => b.created - a.created).map(s => ({ id: s.id, code: s.code, fio: s.personal.fio, nick: s.personal.nick, created: s.created, total: s.total, max: s.max, status: s.status }))));
app.get('/api/admin/subs/:id', admin, (q, r) => { const s = store.submissions.find(x => x.id === q.params.id); s ? r.json(s) : r.status(404).json({ error: 'none' }); });
app.patch('/api/admin/subs/:id', admin, (q, r) => {
  const s = store.submissions.find(x => x.id === q.params.id); if (!s) return r.status(404).json({ error: 'none' });
  const c = getCfg(); const b = q.body || {}; s.scores ||= {}; const clamp = (v, max) => Math.max(0, Math.min(max, Number(v) || 0));
  let openScore = 0; let sitScore = 0;
  for (const x of c.open) { s.scores[x.id] = clamp(b.scores?.[x.id], x.points); openScore += s.scores[x.id]; }
  for (const x of c.situations) { s.scores[x.id] = clamp(b.scores?.[x.id], x.points); sitScore += s.scores[x.id]; }
  s.theoryScore = c.theory.reduce((total, x) => total + (s.scores[x.id] || 0), 0); s.openScore = openScore; s.sitScore = sitScore; s.total = s.theoryScore + openScore + sitScore;
  if (b.status) s.status = String(b.status); if (b.comment !== undefined) s.comment = String(b.comment).slice(0, 4000);
  writeStore(); r.json({ ok: true, total: s.total, verdict: verdict(s.total) });
});
app.delete('/api/admin/subs/:id', admin, (q, r) => { const before = store.submissions.length; store.submissions = store.submissions.filter(s => s.id !== q.params.id); if (store.submissions.length !== before) writeStore(); r.json({ ok: true }); });

app.use('/api', (q, r) => r.status(404).json({ error: 'not_found' }));
app.get('*', (q, r) => r.sendFile('index.html', { root: path.join(__dirname, 'public') }));
app.use((error, q, r, next) => { console.error(error); r.status(500).json({ error: 'server_error' }); });
app.listen(PORT, '0.0.0.0', () => console.log(`Портал прокуратуры запущен: http://localhost:${PORT}`));
