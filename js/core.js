'use strict';
/* ============================================================
   DayFlow — المنطق الأساسي: التواريخ، البيانات، التذكيرات
   ============================================================ */

/* ---------- أدوات عامة ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const pad = n => String(n).padStart(2, '0');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- التواريخ (بالتوقيت المحلي، مش UTC) ---------- */
const dk = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pd = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addD = (k, n) => { const d = pd(k); d.setDate(d.getDate() + n); return dk(d); };
const diffD = (a, b) => Math.round((pd(a) - pd(b)) / 864e5);
const dim = (y, m) => new Date(y, m + 1, 0).getDate();
const addM = (k, n) => {
  const d = pd(k), day = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, dim(d.getFullYear(), d.getMonth())));
  return dk(d);
};
/* الأسبوع في مصر يبدأ السبت */
const wkStart = k => addD(k, -((pd(k).getDay() + 1) % 7));

const LOC = 'ar-EG-u-nu-latn';
const F = {
  dm: new Intl.DateTimeFormat(LOC, { day: 'numeric', month: 'long' }),
  dms: new Intl.DateTimeFormat(LOC, { day: 'numeric', month: 'short' }),
  my: new Intl.DateTimeFormat(LOC, { month: 'long', year: 'numeric' }),
  ms: new Intl.DateTimeFormat(LOC, { month: 'short' }),
  m: new Intl.DateTimeFormat(LOC, { month: 'long' })
};
const WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const WDS = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

const num = n => (Number(n) || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
const money = n => num(n) + ' ج.م';
const mins = s => { const [h, m] = (s || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
const endMin = t => { const s = mins(t.start), e = mins(t.end); return e > s ? e : 1440; };
const dur = t => { const s = mins(t.start); let e = mins(t.end); if (e <= s) e += 1440; return e - s; };
const t12 = s => {
  if (!s) return '';
  const [h, m] = s.split(':').map(Number);
  return `${h % 12 || 12}:${pad(m)} ${h >= 12 && h < 24 ? 'م' : 'ص'}`;
};
const hr12 = h => `${h % 12 || 12}${h % 24 >= 12 ? 'م' : 'ص'}`;
const spanTxt = m => {
  m = Math.max(0, Math.round(m));
  if (m < 60) return `${m} دقيقة`;
  const h = Math.floor(m / 60), r = m % 60;
  const hs = h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h <= 10 ? `${h} ساعات` : `${h} ساعة`;
  return r ? `${hs} و${r} د` : hs;
};
const fmtDur = m => m < 60 ? `${m} د` : `${Math.floor(m / 60)}س${m % 60 ? ' ' + (m % 60) + 'د' : ''}`;
const dayLabel = k => {
  const n = diffD(k, dk());
  if (n === 0) return 'النهارده';
  if (n === 1) return 'بكرة';
  if (n === -1) return 'امبارح';
  return `${WD[pd(k).getDay()]} ${F.dm.format(pd(k))}`;
};
const inLabel = n => n < 0 ? `متأخر ${-n} ${-n <= 10 ? 'أيام' : 'يوم'}`.replace('1 أيام', 'يوم') : n === 0 ? 'النهارده' : n === 1 ? 'بكرة' : n === 2 ? 'بعد يومين' : n <= 10 ? `بعد ${n} أيام` : `بعد ${n} يوم`;
const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };

/* ---------- التصنيفات ---------- */
const CATS = [
  { key: 'الچيم', page: 'gym', icon: 'dumbbell', c: '--c-gym' },
  { key: 'الشغل', page: 'work', icon: 'briefcase', c: '--c-work' },
  { key: 'الكورسات', page: 'courses', icon: 'play', c: '--c-course' },
  { key: 'المذاكرة', page: 'study', icon: 'cap', c: '--c-study' },
  { key: 'شخصي', page: null, icon: 'spark', c: '--c-life' }
];
const catOf = k => CATS.find(c => c.key === k) || CATS[4];
const REPEATS = [{ v: 'once', l: 'مرة واحدة' }, { v: 'daily', l: 'يوميًا' }, { v: 'weekly', l: 'أسبوعيًا' }, { v: 'monthly', l: 'شهريًا' }];

/* ---------- البيانات ---------- */
const STORE = 'dayflow';
const DEFAULTS = () => ({
  tasks: [], income: [], debts: [], bills: [], courses: [], subjects: [], assess: [], expenses: [],
  settings: { mode: 'dark', accent: 'violet', paletteV: 2, name: '', cash: 0, lead: 30, sound: true, gymGoal: 4, college: '', year: '', onboarded: false }
});

function normalize(raw) {
  const d = DEFAULTS(), r = raw && typeof raw === 'object' ? raw : {};
  ['tasks', 'income', 'debts', 'bills', 'courses', 'subjects', 'assess', 'expenses'].forEach(k => { d[k] = Array.isArray(r[k]) ? r[k] : []; });
  const rs = r.settings || {};
  Object.assign(d.settings, rs);
  if (rs.mode === undefined && rs.theme) d.settings.mode = rs.theme === 'light' ? 'light' : 'dark';
  delete d.settings.theme; delete d.settings.lang;
  if (!rs.paletteV) { d.settings.accent = 'violet'; d.settings.paletteV = 2; } /* رجوع للموف كلون أساسي */
  const hasData = d.tasks.length || d.income.length || d.bills.length || d.subjects.length;
  if (rs.onboarded === undefined && hasData) d.settings.onboarded = true;
  d.settings.cash = +d.settings.cash || 0;
  d.settings.lead = +d.settings.lead || 30;
  d.settings.gymGoal = +d.settings.gymGoal || 4;
  d.tasks.forEach(t => {
    t.id = t.id || uid(); t.done = t.done && typeof t.done === 'object' ? t.done : {};
    t.repeat = t.repeat || 'once'; t.category = t.category || 'شخصي'; t.end = t.end || t.start; t.note = t.note || '';
  });
  d.income.forEach(x => { x.id = x.id || uid(); x.amount = +x.amount || 0; });
  d.debts.forEach(x => { x.id = x.id || uid(); x.amount = +x.amount || 0; x.paid = +x.paid || 0; });
  d.bills.forEach(x => { x.id = x.id || uid(); x.amount = +x.amount || 0; x.paid = !!x.paid; x.type = x.type || 'التزام آخر'; });
  d.expenses.forEach(x => { x.id = x.id || uid(); x.amount = +x.amount || 0; });
  d.subjects.forEach(x => { x.id = x.id || uid(); });
  d.assess.forEach(a => {
    a.id = a.id || uid();
    a.grade = a.grade === '' || a.grade == null ? null : +a.grade;
    a.outof = a.outof === '' || a.outof == null ? null : +a.outof;
  });
  return d;
}
function load() {
  try { return normalize(JSON.parse(localStorage.getItem(STORE) || '{}')); } catch (e) { return normalize({}); }
}
let db = load();
function save() { try { localStorage.setItem(STORE, JSON.stringify(db)); } catch (e) { toast('مفيش مساحة تخزين كفاية على الجهاز'); } }

/* ---------- المواعيد ---------- */
function occurs(t, d) {
  if (t.repeat === 'once' || !t.repeat) return t.date === d;
  if (d < t.date) return false;
  if (t.repeat === 'daily') return true;
  if (t.repeat === 'weekly') return pd(t.date).getDay() === pd(d).getDay();
  if (t.repeat === 'monthly') {
    const D = pd(d), want = pd(t.date).getDate();
    return D.getDate() === Math.min(want, dim(D.getFullYear(), D.getMonth()));
  }
  return false;
}
function tasksOn(d, cat) {
  return db.tasks
    .filter(t => occurs(t, d) && (!cat || t.category === cat))
    .map(t => ({ ...t, date: d, isDone: !!(t.done && t.done[d]), series: t.date }))
    .sort((a, b) => a.start.localeCompare(b.start));
}
function repeatText(t) {
  if (t.repeat === 'daily') return 'يوميًا';
  if (t.repeat === 'weekly') return `كل ${WD[pd(t.date).getDay()]}`;
  if (t.repeat === 'monthly') return `كل شهر يوم ${pd(t.date).getDate()}`;
  return F.dm.format(pd(t.date));
}

/* ---------- الفلوس ---------- */
const sum = (arr, f = x => x.amount) => arr.reduce((s, x) => s + (+f(x) || 0), 0);
function wallet() { return db.settings.cash + sum(db.income) - sum(db.expenses); }
function debtLeft() { return sum(db.debts, d => Math.max(0, d.amount - d.paid)); }
function dueTotal() { return sum(db.bills.filter(b => !b.paid)); }
function netAvailable() { return wallet() - debtLeft() - dueTotal(); }
function monthOf(arr, ym) { return arr.filter(x => (x.date || '').slice(0, 7) === ym); }

/* ---------- التقييمات ---------- */
function subjectAvg(name) {
  const g = db.assess.filter(a => a.subject === name && a.grade != null && a.outof > 0);
  const o = sum(g, a => a.outof);
  return o ? sum(g, a => a.grade) / o * 100 : null;
}

/* ---------- الإشعارات والصوت ---------- */
let swReg = null;
function chime() {
  if (!db.settings.sound) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [[784, 0], [1175, .16], [1568, .32]].forEach(([f, t]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
      const s = ctx.currentTime + t;
      g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(.18, s + .03); g.gain.exponentialRampToValueAtTime(.0001, s + .6);
      o.start(s); o.stop(s + .65);
    });
    setTimeout(() => ctx.close && ctx.close(), 1500);
  } catch (e) { /* الصوت اختياري */ }
}
async function notify(title, body, tag) {
  toast(title, { ms: 7000 });
  if ('Notification' in window && Notification.permission === 'granted') {
    const opts = { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag, dir: 'rtl', lang: 'ar' };
    try {
      if (swReg && swReg.showNotification) await swReg.showNotification(title, opts);
      else new Notification(title, opts);
    } catch (e) { /* ignore */ }
  }
}
function seen() {
  try { const o = JSON.parse(localStorage.getItem('dayflow_seen') || '{}'); return o.d === dk() ? o : { d: dk(), k: {} }; }
  catch (e) { return { d: dk(), k: {} }; }
}
function once(k) {
  const s = seen();
  if (s.k[k]) return false;
  s.k[k] = 1;
  try { localStorage.setItem('dayflow_seen', JSON.stringify(s)); } catch (e) { /* ignore */ }
  return true;
}
function checkReminders() {
  const today = dk(), nm = nowMin(), lead = db.settings.lead;
  tasksOn(today).forEach(t => {
    const s = mins(t.start);
    if (!t.isDone && nm >= s - lead && nm < s && once('t' + t.id)) {
      notify(`بعد ${spanTxt(s - nm)}: ${t.title}`, `${t.category} · ${t12(t.start)}`, 't' + t.id);
      chime();
    }
  });
  db.assess.forEach(a => {
    const n = diffD(a.date, today);
    if ((n === 7 || n === 1) && once(`a${a.id}${n}`)) notify(`${n === 1 ? 'بكرة' : 'بعد أسبوع'}: ${a.subject} — ${a.type}`, 'وقت المراجعة', 'a' + a.id);
  });
  const w = wallet();
  db.bills.filter(b => !b.paid).forEach(b => {
    const n = diffD(b.date, today);
    if ([5, 1, 0].includes(n) && once(`b${b.id}${n}`)) notify(`${n === 0 ? 'النهارده' : n === 1 ? 'بكرة' : 'بعد 5 أيام'} موعد ${b.type}: ${b.name}`, `المبلغ ${money(b.amount)}`, 'b' + b.id);
    if (n >= 0 && n <= 7 && w < b.amount && once('s' + b.id)) notify('شد حيلك، رصيدك مش كفاية', `${b.name} · ${money(b.amount)} — المتاح ${money(w)}`, 's' + b.id);
  });
}

/* ---------- بيانات تجريبية ---------- */
function seedDemo() {
  const T = dk(), D = n => addD(T, n), M = n => addM(T, n);
  const mk = (title, category, date, start, end, repeat, note = '') => ({ id: uid(), demo: true, title, category, date, start, end, repeat, note, done: {} });
  const ws = wkStart(T);
  const tasks = [
    mk('تمرين دفع — صدر وكتف', 'الچيم', ws, '18:30', '20:00', 'weekly', 'ضغط بار · تجميع'),
    mk('تمرين سحب — ضهر وباي', 'الچيم', addD(ws, 2), '18:30', '20:00', 'weekly'),
    mk('تمرين رجل', 'الچيم', addD(ws, 4), '19:00', '20:30', 'weekly'),
    mk('شغل — مشروع العميل', 'الشغل', T, '09:30', '14:00', 'weekly', 'تسليم النسخة الأولى'),
    mk('اجتماع الفريق', 'الشغل', T, '15:00', '15:45', 'once'),
    mk('كورس React المتقدم', 'الكورسات', addD(ws, 1), '21:00', '22:30', 'weekly', 'الدرس الخامس'),
    mk('مذاكرة برمجة 2', 'المذاكرة', T, '16:30', '18:00', 'once', 'مراجعة الـ Recursion'),
    mk('مذاكرة تحليل نظم', 'المذاكرة', addD(ws, 3), '17:00', '19:00', 'weekly'),
    mk('مراجعة الميزانية الشهرية', 'شخصي', M(0), '21:30', '22:00', 'monthly')
  ];
  tasks.forEach(t => {
    for (let i = -6; i < 0; i++) { const d = D(i); if (occurs(t, d) && i !== -3) t.done[d] = true; }
  });
  const inc = (amount, date, note) => ({ id: uid(), demo: true, amount, date, note });
  const income = [inc(2800, T, 'دفعة عميل'), inc(3500, D(-2), 'مشروع تصميم'), inc(1800, D(-9), 'شغل حر'), inc(4200, M(-1), 'مرتب'), inc(1500, addM(D(-4), -1), 'مشروع'), inc(3900, M(-2), 'مرتب')];
  const bills = [
    { id: uid(), demo: true, name: 'قسط الموبايل', amount: 850, date: D(3), type: 'قسط', paid: false, monthly: true },
    { id: uid(), demo: true, name: 'جمعية الشغل', amount: 1000, date: D(11), type: 'جمعية', paid: false, monthly: true },
    { id: uid(), demo: true, name: 'فاتورة الإنترنت', amount: 280, date: D(1), type: 'التزام آخر', paid: false, monthly: true }
  ];
  const debts = [{ id: uid(), demo: true, name: 'سلفة من أحمد', amount: 2000, paid: 500, note: 'لحد آخر الشهر' }];
  const expenses = [{ id: uid(), demo: true, amount: 500, date: D(-6), note: 'سداد: سلفة من أحمد', debtId: debts[0].id }];
  const subjects = [{ id: uid(), demo: true, name: 'برمجة 2', note: 'CS201' }, { id: uid(), demo: true, name: 'تحليل نظم', note: 'IS210' }, { id: uid(), demo: true, name: 'رياضة متقطعة', note: 'MA220' }];
  const as = (subject, type, grade, outof, date) => ({ id: uid(), demo: true, subject, type, grade, outof, date });
  const assess = [as('برمجة 2', 'Assignment', 18, 20, D(-12)), as('برمجة 2', 'Quiz', 7, 10, D(-5)), as('تحليل نظم', 'Assignment', 13, 20, D(-8)), as('رياضة متقطعة', 'Quiz', 6, 10, D(-3)), as('برمجة 2', 'Midterm', null, 30, D(6)), as('تحليل نظم', 'Quiz', null, 10, D(2)), as('رياضة متقطعة', 'Final', null, 60, D(24))];
  db.tasks.push(...tasks); db.income.push(...income); db.bills.push(...bills); db.debts.push(...debts);
  db.expenses.push(...expenses); db.subjects.push(...subjects); db.assess.push(...assess);
  db.settings.cash = db.settings.cash || 2400;
  db.settings.college = db.settings.college || 'كلية الحاسبات والمعلومات';
  db.settings.year = db.settings.year || 'الفرقة الثانية';
  db.settings.demoCash = true;
}
function clearDemo() {
  ['tasks', 'income', 'debts', 'bills', 'subjects', 'assess', 'expenses'].forEach(k => { db[k] = db[k].filter(x => !x.demo); });
  if (db.settings.demoCash) { db.settings.cash = 0; delete db.settings.demoCash; }
}
const hasDemo = () => ['tasks', 'income', 'debts', 'bills', 'subjects', 'assess', 'expenses'].some(k => db[k].some(x => x.demo));
