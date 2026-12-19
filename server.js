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
let ACTIVE_DATA_PATH = DATA_PATH;
try { fs.mkdirSync(path.dirname(ACTIVE_DATA_PATH), { recursive: true }); } catch { ACTIVE_DATA_PATH = path.join(__dirname, 'data.json'); }

const DEFAULT_SITE = {
  brandName: 'ПРОКУРАТУРА', brandSubtitle: 'РОССИЯ ОНЛАЙН · ТВЕРСКОЙ',
  statusButton: 'Проверить статус', adminButton: 'Администрация',
  sidebarEyebrow: 'Квалификационная комиссия', sidebarTitle: 'Порядок\nи законность',
  sidebarText: 'Портал отбора кандидатов на службу в прокуратуре игрового проекта.', sealYear: '1722',
  historyTitle: 'Вехи истории', history: [
    { year: '1722', text: 'Учреждение прокуратуры Петром I' },
    { year: '1864', text: 'Судебная реформа и развитие надзора' },
    { year: '1922', text: 'Создание советской прокуратуры' },
    { year: '1995', text: 'Современная система органов' }
  ],
  powersTitle: 'В полномочия входит', powers: ['Надзор за соблюдением законов', 'Защита прав граждан', 'Государственное обвинение'],
  heroEyebrow: 'Официальный портал · набор 2026', heroPrimary: 'Начать прохождение', heroSecondary: 'Регламент отбора',
  heroTitle: 'Квалификационный отбор\nна службу в прокуратуре',
  heroText: 'Портал предназначен для проверки теоретических знаний, знания полномочий прокурора, процессуальной грамотности, этики и способности применять законодательство на практике.',
  heroNote: 'Заполнение всех этапов обязательно. Итоговый балл складывается из теории, развёрнутых ответов и ситуационных задач.',
  stats: [{ value: '04', label: 'этапа отбора' }, { value: '230', label: 'максимум баллов' }, { value: '60', label: 'заданий теста' }, { value: '40', label: 'минут на прохождение' }],
  stagesTitle: 'Четыре этапа\nкандидатского пути', stagesEyebrow: 'Как проходит отбор',
  stages: [
    { number: '01', title: 'Личные данные', text: 'Анкета кандидата, игровой никнейм, опыт и подтверждение достоверности.' },
    { number: '02', title: 'Тестирование', text: 'Теория и развёрнутые ответы по полномочиям, процессу и служебной этике.' },
    { number: '03', title: 'Ситуации', text: 'Практические кейсы, где важны логика решения и правовая позиция.' },
    { number: '04', title: 'Обращение', text: 'Мотивация и дополнительная информация для квалификационной комиссии.' }
  ],
  quoteText: 'Законность — это не формальность, а ежедневная ответственность перед людьми.', quoteCaption: 'Квалификационная комиссия · Тверской',
  teamTitle: 'Состав прокуратуры', teamEyebrow: 'Прокуратура Тверского сервера', teamText: 'Сотрудники прокуратуры и их должности.', team: [],
  footerBrand: 'ПРОКУРАТУРА', footerSubtitle: 'Россия Онлайн · Тверской', footerText: 'Квалификационный портал отбора кандидатов', footerAuthor: 'Автор сайта — Влад Казначейский', footerYear: '2026',
  examEyebrow: 'Квалификационный отбор · 2026', timerLabel: 'ВРЕМЯ', stageLabels: ['Анкета', 'Тестирование', 'Ситуации', 'Обращение'], stageTitles: ['Личные данные кандидата', 'Теоретическая подготовка', 'Ситуационные задачи', 'Обращение в комиссию'], exitButton: 'Выйти из теста', backButton: 'Назад', nextButton: 'Продолжить', submitButton: 'Отправить обращение',
  appealPrompt: 'Опишите мотивацию поступления на службу, опыт в проекте и иную информацию, которую комиссия должна учесть.',
  personalTitle: 'Сведения о кандидате', personalIntro: 'Укажите данные так, как они отображаются в проекте «Россия Онлайн». Все поля анкеты обязательны для рассмотрения.',
  theoryTitle: 'Теоретическая часть', theoryIntro: 'Выберите один вариант ответа. Правильность закрытых вопросов проверяется автоматически.',
  openTitle: 'Развёрнутые ответы', openIntro: 'Ответьте своими словами. Эти задания проверяются комиссией вручную.',
  situationTitle: 'Практические ситуации', situationIntro: 'Опишите последовательность действий прокурора, правовую оценку и основания решения. Ответы оцениваются по критериям, указанным в задании.',
  appealTitle: 'Финальное обращение', successEyebrow: 'Заявка зарегистрирована', successTitle: 'Спасибо, кандидат', successHint: 'Сохраните регистрационный код. По нему можно проверить статус рассмотрения.',
  statusEyebrow: 'Проверка заявки', statusTitle: 'Статус кандидата', statusHint: 'Введите код, полученный после отправки анкеты.', statusCodeLabel: 'Код заявки', statusSubmit: 'Проверить',
  adminEyebrow: 'Закрытый раздел', adminTitle: 'Администрация', adminHint: 'Доступ к банку вопросов и реестру заявок.', adminSubmit: 'Войти'
};

function mergeDefaults(defaults, current) {
  if (Array.isArray(defaults)) return Array.isArray(current) && current.length ? current : JSON.parse(JSON.stringify(defaults));
  if (defaults && typeof defaults === 'object') return Object.fromEntries(Object.keys(defaults).map(key => [key, mergeDefaults(defaults[key], current?.[key])]));
  return current ?? defaults;
}

const nid = () => crypto.randomBytes(6).toString('hex');
const buildSeed = () => ({
  ...raw.meta,
  site: JSON.parse(JSON.stringify(DEFAULT_SITE)),
  theory: raw.theory.map((t, i) => ({
    id: nid(), points: i < 12 ? 1 : i < 28 ? 2 : 3, text: t[0], basis: t[6],
    options: [1, 2, 3, 4].map(n => ({ id: nid(), text: t[n], correct: t[5] === n }))
  })),
  open: raw.open.map(o => ({ id: nid(), points: 5, text: o[0], model: o[1], criteria: o[2], basis: o[3] })),
  situations: raw.situations.map(s => ({ id: nid(), points: 10, title: s[0], text: s[1], model: s[2], criteria: s[3], basis: s[4] }))
});

function readStore() {
  try {
    const value = JSON.parse(fs.readFileSync(ACTIVE_DATA_PATH, 'utf8'));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('invalid_store');
    return { settings: value.settings && typeof value.settings === 'object' ? value.settings : null, submissions: Array.isArray(value.submissions) ? value.submissions : [] };
  } catch {
    return { settings: null, submissions: [] };
  }
}
let store = readStore();
function writeStore() {
  const payload = JSON.stringify(store, null, 2);
  try {
    fs.mkdirSync(path.dirname(ACTIVE_DATA_PATH), { recursive: true });
    const tmp = `${ACTIVE_DATA_PATH}.tmp`;
    fs.writeFileSync(tmp, payload, 'utf8');
    fs.renameSync(tmp, ACTIVE_DATA_PATH);
  } catch (error) {
    const fallback = path.join(__dirname, 'data.json');
    if (ACTIVE_DATA_PATH === fallback) throw error;
    ACTIVE_DATA_PATH = fallback;
    const tmp = `${fallback}.tmp`;
    fs.writeFileSync(tmp, payload, 'utf8');
    fs.renameSync(tmp, fallback);
    console.warn(`DATA_PATH недоступен. Используется ${fallback}`);
  }
}
const PLACEHOLDER_REPAIRS = {
  brandName: ['Название бренда'],
  brandSubtitle: ['Подпись бренда'],
  statusButton: ['Кнопка проверки статуса'],
  adminButton: ['Кнопка администрации'],
  sidebarEyebrow: ['Надпись комиссии'],
  sidebarTitle: ['Заголовок боковой панели'],
  sidebarText: ['Описание боковой панели'],
  sealYear: ['Год на эмблеме'],
  historyTitle: ['Заголовок истории'],
  powersTitle: ['Заголовок полномочий'],
  heroEyebrow: ['Надпись над заголовком'],
  heroPrimary: ['Главная кнопка'],
  heroSecondary: ['Вторая кнопка'],
  heroTitle: ['Заголовок'],
  heroText: ['Описание'],
  heroNote: ['Информационная заметка'],
  stagesTitle: ['Заголовок этапов'],
  stagesEyebrow: ['Надпись этапов'],
  quoteText: ['Цитата'],
  quoteCaption: ['Подпись цитаты'],
  teamTitle: ['Заголовок раздела', 'Состав комиссии'],
  teamEyebrow: ['Надпись раздела', 'Квалификационная комиссия'],
  teamText: ['Описание раздела', 'Добавьте состав комиссии через административную панель.'],
  footerBrand: ['Бренд в подвале'],
  footerSubtitle: ['Подпись в подвале'],
  footerText: ['Текст в подвале'],
  footerAuthor: ['Автор'],
  footerYear: ['Год'],
  examEyebrow: ['Надпись экзамена'],
  timerLabel: ['Подпись таймера'],
  appealPrompt: ['Приглашение к обращению'],
  personalTitle: ['Заголовок анкеты'],
  personalIntro: ['Описание анкеты'],
  theoryTitle: ['Заголовок теории'],
  theoryIntro: ['Описание теории'],
  openTitle: ['Заголовок развёрнутых ответов'],
  openIntro: ['Описание развёрнутых ответов'],
  situationTitle: ['Заголовок ситуаций'],
  situationIntro: ['Описание ситуаций'],
  appealTitle: ['Заголовок обращения'],
  statusEyebrow: ['Надпись статуса'],
  statusTitle: ['Заголовок статуса'],
  statusHint: ['Описание статуса'],
  statusCodeLabel: ['Подпись кода'],
  statusSubmit: ['Кнопка статуса'],
  adminEyebrow: ['Надпись входа'],
  adminTitle: ['Заголовок входа'],
  adminHint: ['Описание входа']
};
function repairPlaceholders(site) {
  let changed = false;
  for (const [key, values] of Object.entries(PLACEHOLDER_REPAIRS)) {
    if (values.includes(site[key])) { site[key] = DEFAULT_SITE[key]; changed = true; }
  }
  if (site.history?.[0]?.text === 'Учреждение прокуратуры Петром') { site.history[0].text = DEFAULT_SITE.history[0].text; changed = true; }
  if (['заданий в тесте', 'заданий в банке'].includes(site.stats?.[2]?.label)) { site.stats[2].label = DEFAULT_SITE.stats[2].label; changed = true; }
  if (Array.isArray(site.stageLabels)) {
    DEFAULT_SITE.stageLabels.forEach((value, index) => { if (site.stageLabels[index] === `Название этапа ${index + 1}`) { site.stageLabels[index] = value; changed = true; } });
  }
  if (Array.isArray(site.stageTitles)) {
    DEFAULT_SITE.stageTitles.forEach((value, index) => { if (site.stageTitles[index] === `Заголовок этапа ${index + 1}`) { site.stageTitles[index] = value; changed = true; } });
  }
  return changed;
}
function getCfg() {
  if (!store.settings) { store.settings = buildSeed(); writeStore(); }
  const site = mergeDefaults(DEFAULT_SITE, store.settings.site);
  const repaired = repairPlaceholders(site);
  if (repaired || JSON.stringify(site) !== JSON.stringify(store.settings.site)) { store.settings.site = site; writeStore(); }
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

app.get('/health', (q, r) => r.json({ ok: true, service: 'prosecutor-exam' }));
app.get('/api/config', (q, r) => {
  try { return r.json(pub(getCfg())); }
  catch (error) { console.error('CONFIG_ERROR', error); return r.status(503).json({ error: 'config_unavailable' }); }
});
app.get('/api/admin/config', admin, (q, r) => r.json(getCfg()));
const saveAdminConfig = (q, r) => { const c = q.body || {}; if (!Array.isArray(c.theory) || !Array.isArray(c.open) || !Array.isArray(c.situations) || !c.site || typeof c.site !== 'object') return r.status(400).json({ error: 'invalid_config' }); setCfg(c); r.json({ ok: true }); };
app.put('/api/admin/config', admin, saveAdminConfig);
app.post('/api/admin/config/keepalive', admin, saveAdminConfig);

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
