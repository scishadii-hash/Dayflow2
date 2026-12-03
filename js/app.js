'use strict';
/* ============================================================
   DayFlow — التوجيه، النوافذ، الأحداث، التشغيل
   ============================================================ */

const PAGES = {
  home: { t: 'النهارده', ic: 'home', fn: pageHome },
  schedule: { t: 'جدولي', ic: 'calendar', fn: pageSchedule },
  gym: { t: 'الچيم', ic: 'dumbbell', fn: () => pageCat('gym') },
  work: { t: 'الشغل', ic: 'briefcase', fn: () => pageCat('work') },
  courses: { t: 'الكورسات', ic: 'play', fn: () => pageCat('courses') },
  money: { t: 'الفلوس', ic: 'wallet', fn: pageMoney },
  study: { t: 'التعليم', ic: 'cap', fn: pageStudy },
  settings: { t: 'الإعدادات', ic: 'sliders', fn: pageSettings }
};
const NAV_MAIN = ['home', 'schedule'], NAV_ACT = ['gym', 'work', 'courses'], NAV_LIFE = ['money', 'study'];

/* ---------- المظهر ---------- */
function applyTheme() {
  const m = db.settings.mode;
  const dark = m === 'auto' ? matchMedia('(prefers-color-scheme: dark)').matches : m !== 'light';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.dataset.accent = db.settings.accent;
  const meta = $('meta[name=theme-color]');
  if (meta) meta.content = dark ? '#0B1015' : '#E9ECF1';
}

/* ---------- الرسم ---------- */
function commit(msg) { save(); render(false); if (msg) toast(msg); }

function render(anim = false) {
  const main = $('#main'), y = window.scrollY;
  const P = PAGES[ui.page] || PAGES.home;
  main.innerHTML = P.fn();
  document.title = `${P.t} · DayFlow`;
  $$('[data-nav]').forEach(a => { const on = a.dataset.nav === ui.page; if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const more = $('#moreBtn');
  if (more) more.classList.toggle('on', ['gym', 'work', 'courses', 'settings'].includes(ui.page));
  if (anim) { main.classList.remove('enter'); void main.offsetWidth; main.classList.add('enter'); }
  post(anim);
  if (!anim) window.scrollTo(0, y);
}

function post(anim) {
  const instant = !anim || reduceMotion();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $$('.ring-v').forEach(c => { if (instant) c.style.transition = 'none'; c.style.strokeDashoffset = c.dataset.off; });
    $$('.bar').forEach(b => { if (instant) b.style.transition = 'none'; b.style.height = b.dataset.h + '%'; });
    $$('.bar-t i').forEach(b => { if (instant) b.style.transition = 'none'; b.style.width = b.dataset.w + '%'; });
  }));
  if (anim && !reduceMotion()) animateCounts();
}
function animateCounts() {
  $$('.cnt').forEach(el => {
    const n = +el.dataset.n, kind = el.dataset.kind, t0 = performance.now(), D = 900;
    const fmtv = v => kind === 'money' ? money(Math.round(v)) : kind === 'pct' ? Math.round(v) + '%' : kind === 'hrs' ? (Math.round(v * 10) / 10) + ' ساعة' : num(Math.round(v));
    const step = now => {
      const p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmtv(n * e);
      if (p < 1) requestAnimationFrame(step); else el.textContent = fmtv(n);
    };
    el.textContent = fmtv(0); requestAnimationFrame(step);
  });
}
/* ---------- التوجيه ---------- */
function route() {
  const p = (location.hash.replace(/^#\/?/, '') || 'home');
  ui.page = PAGES[p] ? p : 'home';
  closeSheet(true);
  render(true);
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

/* ---------- نوافذ النماذج ---------- */
function nextHour() { const h = Math.min(23, new Date().getHours() + 1); return `${pad(h)}:00`; }
function taskSheet(t, opt = {}) {
  const edit = !!(t && t.id);
  const isToday = (opt.date || ui.sel) === dk();
  const st = edit ? t.start : (isToday ? nextHour() : '09:00');
  const en = edit ? t.end : `${pad((mins(st) / 60 + 1) % 24 | 0)}:${st.slice(3)}`;
  const b = edit ? t : { title: '', category: opt.cat || 'شخصي', date: opt.date || ui.sel || dk(), start: st, end: en, repeat: 'once', note: '' };
  openSheet({
    title: edit ? 'تعديل الموعد' : 'موعد جديد',
    sub: edit && t.repeat !== 'once' ? 'التعديل بيشمل كل التكرارات' : '',
    body: grid(
      fld('اسم الموعد', 'title', { value: b.title, required: true, full: true, ph: 'مثلًا: تمرين صدر' }) +
      chips('النوع', 'category', CATS.map(c => ({ v: c.key, l: c.key, ic: c.icon, c: c.c })), b.category) +
      fld(b.repeat === 'once' ? 'التاريخ' : 'يبدأ من', 'date', { type: 'date', value: b.date, required: true, full: true }) +
      fld('من الساعة', 'start', { type: 'time', value: b.start, required: true }) +
      fld('إلى الساعة', 'end', { type: 'time', value: b.end, required: true }) +
      chips('التكرار', 'repeat', REPEATS, b.repeat) +
      area('ملاحظات', 'note', b.note)
    ),
    extra: edit ? `<button type="button" class="btn danger-soft" data-act="delTask" data-id="${t.id}" aria-label="حذف">${icon('trash', 18)}</button>` : '',
    onSubmit: fd => {
      const v = { title: fd.get('title').trim(), category: fd.get('category') || 'شخصي', date: fd.get('date'), start: fd.get('start'), end: fd.get('end'), repeat: fd.get('repeat') || 'once', note: fd.get('note').trim() };
      if (!v.title) return false;
      if (edit) Object.assign(db.tasks.find(x => x.id === t.id), v);
      else db.tasks.push({ id: uid(), done: {}, ...v });
      if (!edit) ui.sel = v.date;
      commit(edit ? 'تم تحديث الموعد' : 'تم حفظ الموعد');
    }
  });
}
function incomeSheet(x) {
  const edit = !!x;
  const b = x || { amount: '', date: dk(), note: '' };
  openSheet({
    title: edit ? 'تعديل الدخل' : 'تسجيل دخل',
    body: grid(fld('المبلغ (ج.م)', 'amount', { type: 'number', value: b.amount, required: true, min: 0, step: 'any', num: true, full: true }) + fld('التاريخ', 'date', { type: 'date', value: b.date, required: true }) + fld('المصدر', 'note', { value: b.note, ph: 'مشروع، مرتب…' })),
    extra: edit ? `<button type="button" class="btn danger-soft" data-act="delIncome" data-id="${x.id}">${icon('trash', 18)}</button>` : '',
    onSubmit: fd => {
      const v = { amount: +fd.get('amount'), date: fd.get('date'), note: fd.get('note').trim() };
      if (!(v.amount > 0)) return false;
      if (edit) Object.assign(x, v); else db.income.push({ id: uid(), ...v });
      commit('تم تسجيل الدخل');
    }
  });
}
function expenseSheet(x) {
  const edit = !!x, b = x || { amount: '', date: dk(), note: '' };
  openSheet({
    title: edit ? 'تعديل المصروف' : 'تسجيل مصروف',
    body: grid(fld('المبلغ (ج.م)', 'amount', { type: 'number', value: b.amount, required: true, min: 0, step: 'any', num: true, full: true }) + fld('التاريخ', 'date', { type: 'date', value: b.date, required: true }) + fld('على إيه', 'note', { value: b.note, ph: 'أكل، مواصلات…' })),
    extra: edit ? `<button type="button" class="btn danger-soft" data-act="delExpense" data-id="${x.id}">${icon('trash', 18)}</button>` : '',
    onSubmit: fd => {
      const v = { amount: +fd.get('amount'), date: fd.get('date'), note: fd.get('note').trim() };
      if (!(v.amount > 0)) return false;
      if (edit) Object.assign(x, v); else db.expenses.push({ id: uid(), ...v });
      commit('تم تسجيل المصروف');
    }
  });
}
function billSheet(x) {
  const edit = !!x, b = x || { name: '', amount: '', date: addD(dk(), 7), type: 'قسط', monthly: false };
  openSheet({
    title: edit ? 'تعديل الالتزام' : 'التزام جديد', sub: 'هنفكّرك قبل الميعاد بـ 5 أيام ويوم واحد',
    body: grid(
      fld('الاسم', 'name', { value: b.name, required: true, full: true, ph: 'قسط الموبايل، جمعية…' }) +
      chips('النوع', 'type', ['قسط', 'جمعية', 'التزام آخر'].map(v => ({ v, l: v })), b.type) +
      fld('المبلغ (ج.م)', 'amount', { type: 'number', value: b.amount, required: true, min: 0, step: 'any', num: true }) +
      fld('موعد الدفع', 'date', { type: 'date', value: b.date, required: true }) +
      toggle('يتكرر كل شهر', 'monthly', b.monthly, 'بعد السداد بيتجدول الشهر الجاي تلقائي')
    ),
    extra: edit ? `<button type="button" class="btn danger-soft" data-act="delBill" data-id="${x.id}">${icon('trash', 18)}</button>` : '',
    onSubmit: fd => {
      const v = { name: fd.get('name').trim(), type: fd.get('type') || 'قسط', amount: +fd.get('amount'), date: fd.get('date'), monthly: fd.get('monthly') === 'on' };
      if (!v.name || !(v.amount > 0)) return false;
      if (edit) Object.assign(x, v); else db.bills.push({ id: uid(), paid: false, ...v });
      commit('تم حفظ الالتزام');
    }
  });
}
function debtSheet(x) {
  const edit = !!x, b = x || { name: '', amount: '', note: '' };
  openSheet({
    title: edit ? 'تعديل الدين' : 'دين جديد',
    body: grid(fld('لمين / إيه', 'name', { value: b.name, required: true, full: true }) + fld('إجمالي المبلغ (ج.م)', 'amount', { type: 'number', value: b.amount, required: true, min: 0, step: 'any', num: true }) + fld('ملاحظة', 'note', { value: b.note })),
    extra: edit ? `<button type="button" class="btn danger-soft" data-act="delDebt" data-id="${x.id}">${icon('trash', 18)}</button>` : '',
    onSubmit: fd => {
      const v = { name: fd.get('name').trim(), amount: +fd.get('amount'), note: fd.get('note').trim() };
      if (!v.name || !(v.amount > 0)) return false;
      if (edit) Object.assign(x, v); else db.debts.push({ id: uid(), paid: 0, ...v });
      commit('تم حفظ الدين');
    }
  });
}
function payDebtSheet(d) {
  const left = Math.max(0, d.amount - d.paid);
  openSheet({
    title: 'سداد دفعة', sub: `${esc(d.name)} · المتبقي ${money(left)}`,
    body: grid(fld('المبلغ (ج.م)', 'amount', { type: 'number', value: left, required: true, min: 0, max: left, step: 'any', num: true, full: true })),
    submit: 'سدّد',
    onSubmit: fd => {
      const a = Math.min(+fd.get('amount'), left);
      if (!(a > 0)) return false;
      d.paid += a;
      db.expenses.push({ id: uid(), amount: a, date: dk(), note: `سداد: ${d.name}`, debtId: d.id });
      commit('تم تسجيل الدفعة');
    }
  });
}
function cashSheet() {
  openSheet({
    title: 'رصيد المحفظة', sub: 'الفلوس اللي معاك فعلًا دلوقتي. الدخل والمصروف بيتحسبوا عليه تلقائي.',
    body: grid(fld('الرصيد الحالي (ج.م)', 'cash', { type: 'number', value: wallet(), required: true, step: 'any', num: true, full: true })),
    onSubmit: fd => { db.settings.cash += (+fd.get('cash') - wallet()); commit('تم تحديث رصيدك'); }
  });
}
function subjectSheet(x) {
  const edit = !!x, b = x || { name: '', note: '' };
  openSheet({
    title: edit ? 'تعديل المادة' : 'مادة جديدة',
    body: grid(fld('اسم المادة', 'name', { value: b.name, required: true, full: true }) + fld('الكود / ملاحظة', 'note', { value: b.note, full: true })),
    extra: edit ? `<button type="button" class="btn danger-soft" data-act="delSubject" data-id="${x.id}">${icon('trash', 18)}</button>` : '',
    onSubmit: fd => {
      const v = { name: fd.get('name').trim(), note: fd.get('note').trim() };
      if (!v.name) return false;
      if (edit) { const old = x.name; Object.assign(x, v); db.assess.forEach(a => { if (a.subject === old) a.subject = v.name; }); }
      else db.subjects.push({ id: uid(), ...v });
      commit('تم حفظ المادة');
    }
  });
}
function assessSheet(x, subject = '') {
  const edit = !!x, b = x || { subject, type: 'Quiz', grade: '', outof: '', date: addD(dk(), 7) };
  openSheet({
    title: edit ? 'تعديل التقييم' : 'تقييم جديد', sub: 'هنفكّرك قبله بأسبوع ويوم. سيب الدرجة فاضية لو لسه ما اتصحّحش.',
    body: `<datalist id="subl">${db.subjects.map(s => `<option value="${esc(s.name)}">`).join('')}</datalist>` + grid(
      fld('المادة', 'subject', { value: b.subject, required: true, list: 'subl', full: true }) +
      chips('النوع', 'type', ['Quiz', 'Assignment', 'Midterm', 'Final', 'Project'].map(v => ({ v, l: v })), b.type) +
      fld('الدرجة', 'grade', { type: 'number', value: b.grade ?? '', min: 0, step: 'any', num: true }) +
      fld('من', 'outof', { type: 'number', value: b.outof ?? '', min: 1, step: 'any', num: true, required: true }) +
      fld('الموعد', 'date', { type: 'date', value: b.date, required: true, full: true })
    ),
    extra: edit ? `<button type="button" class="btn danger-soft" data-act="delAssess" data-id="${x.id}">${icon('trash', 18)}</button>` : '',
    onSubmit: fd => {
      const g = fd.get('grade');
      const v = { subject: fd.get('subject').trim(), type: fd.get('type') || 'Quiz', grade: g === '' ? null : +g, outof: +fd.get('outof'), date: fd.get('date') };
      if (!v.subject || !(v.outof > 0)) return false;
      if (v.grade != null && v.grade > v.outof) { toast('الدرجة أكبر من الدرجة النهائية'); return false; }
      if (edit) Object.assign(x, v); else db.assess.push({ id: uid(), ...v });
      commit('تم حفظ التقييم');
    }
  });
}
function collegeSheet() {
  openSheet({
    title: 'بيانات الدراسة',
    body: grid(fld('الكلية', 'college', { value: db.settings.college, full: true }) + fld('السنة الدراسية', 'year', { value: db.settings.year, full: true })),
    onSubmit: fd => { db.settings.college = fd.get('college').trim(); db.settings.year = fd.get('year').trim(); commit('تم الحفظ'); }
  });
}
function goalSheet() {
  openSheet({
    title: 'هدف الچيم', sub: 'كام جلسة عايز تخلّصها كل أسبوع؟',
    body: grid(chips('عدد الجلسات', 'goal', [1, 2, 3, 4, 5, 6, 7].map(n => ({ v: String(n), l: String(n) })), String(db.settings.gymGoal))),
    onSubmit: fd => { db.settings.gymGoal = +fd.get('goal') || 4; commit('تم تحديث الهدف'); }
  });
}
function moreSheet() {
  const items = ['gym', 'work', 'courses', 'settings'];
  openSheet({
    title: 'المزيد', submit: null,
    body: `<div class="moregrid">${items.map(p => `<a href="#/${p}" class="more-i" data-close>${icon(PAGES[p].ic, 26)}<span>${PAGES[p].t}</span></a>`).join('')}</div>`
  });
}
function welcomeSheet() {
  db.settings.onboarded = true; save();
  openSheet({
    title: 'أهلًا في DayFlow', sub: 'رتّب يومك وفلوسك ودراستك في مكان واحد. ابدأ بتخصيص بسيط.',
    body: grid(
      fld('اسمك', 'name', { full: true, ph: 'بيظهر في التحية' }) +
      `<div class="fld full"><span>لون التطبيق</span><div class="swatches">${ACCENTS.map(a => `<label class="sw" style="--sw:${a.c}"><input type="radio" name="accent" value="${a.v}" ${a.v === db.settings.accent ? 'checked' : ''}><i></i><small>${a.l}</small></label>`).join('')}</div></div>` +
      chips('الوضع', 'mode', [{ v: 'dark', l: 'داكن', ic: 'moon' }, { v: 'light', l: 'فاتح', ic: 'sun' }, { v: 'auto', l: 'تلقائي' }], db.settings.mode)
    ),
    submit: 'ابدأ بأمثلة جاهزة',
    extra: '<button class="btn soft grow" type="submit" value="empty">ابدأ فاضي</button>',
    onSubmit: (fd, which) => {
      db.settings.name = fd.get('name').trim(); db.settings.accent = fd.get('accent') || 'brass'; db.settings.mode = fd.get('mode') || 'dark';
      if (which === 'main') seedDemo();
      applyTheme(); commit();
    }
  });
}

/* ---------- الإجراءات ---------- */
function drop(coll, id, label) {
  const i = db[coll].findIndex(x => x.id === id);
  if (i < 0) return;
  const [item] = db[coll].splice(i, 1);
  closeSheet();
  commit();
  toast(`تم حذف ${label}`, { action: 'تراجع', onAction: () => { db[coll].splice(Math.min(i, db[coll].length), 0, item); commit(); } });
}
function payBill(id) {
  const b = db.bills.find(x => x.id === id);
  if (!b) return;
  if (b.paid) {
    db.expenses = db.expenses.filter(e => e.billId !== id);
    b.paid = false; delete b.paidOn;
    if (b.nextId) { db.bills = db.bills.filter(x => !(x.id === b.nextId && !x.paid)); delete b.nextId; }
    commit('رجّعنا الالتزام لغير مدفوع'); return;
  }
  b.paid = true; b.paidOn = dk();
  db.expenses.push({ id: uid(), amount: b.amount, date: dk(), note: `سداد: ${b.name}`, billId: id });
  if (b.monthly) { const nb = { ...b, id: uid(), date: addM(b.date, 1), paid: false }; delete nb.paidOn; delete nb.nextId; b.nextId = nb.id; db.bills.push(nb); }
  commit(`تم سداد ${b.name}${b.monthly ? ' — اتجدول الشهر الجاي' : ''}`);
}
function exportData() {
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `dayflow-backup-${dk()}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('تم تنزيل النسخة الاحتياطية');
}
function importData(file) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = normalize(JSON.parse(r.result));
      confirmSheet('استرجاع النسخة؟', 'هيتم استبدال كل بياناتك الحالية بالنسخة دي.', 'استرجع', () => { db = d; db.settings.onboarded = true; applyTheme(); commit('تم استرجاع البيانات'); });
    } catch (e) { toast('الملف غير صالح'); }
  };
  r.readAsText(file);
}

const A = {
  addTask: el => taskSheet(null, { date: el.dataset.date, cat: el.dataset.cat }),
  editTask: el => { const t = db.tasks.find(x => x.id === el.dataset.id); if (t) taskSheet(t); },
  delTask: el => drop('tasks', el.dataset.id, 'الموعد'),
  toggleDone: el => {
    const t = db.tasks.find(x => x.id === el.dataset.id), d = el.dataset.date;
    if (!t) return;
    if (t.done[d]) delete t.done[d]; else t.done[d] = true;
    save(); render(false);
    const n = $(`.chk[data-id="${el.dataset.id}"][data-date="${d}"]`);
    if (n && t.done[d]) { n.classList.add('pop'); }
    if (t.done[d] && ui.page === 'home') { const L = tasksOn(dk()); if (L.length && L.every(x => x.isDone)) toast('خلّصت كل مواعيد النهارده. شغل ممتاز'); }
  },
  selDate: el => { ui.sel = el.dataset.date; render(false); },
  calMode: el => { ui.mode = el.dataset.v; render(false); },
  calPrev: () => { ui.sel = ui.mode === 'week' ? addD(ui.sel, -7) : addM(ui.sel, -1); render(false); },
  calNext: () => { ui.sel = ui.mode === 'week' ? addD(ui.sel, 7) : addM(ui.sel, 1); render(false); },
  calToday: () => { ui.sel = dk(); render(false); },
  gymGoal: goalSheet,
  goMoney: () => { location.hash = '#/money'; },
  goStudy: () => { location.hash = '#/study'; },
  more: moreSheet,
  moneyTab: el => { ui.moneyTab = el.dataset.v; render(true); },
  addIncome: () => incomeSheet(), editIncome: el => incomeSheet(db.income.find(x => x.id === el.dataset.id)), delIncome: el => drop('income', el.dataset.id, 'الدخل'),
  addExpense: () => expenseSheet(), editExpense: el => expenseSheet(db.expenses.find(x => x.id === el.dataset.id)), delExpense: el => drop('expenses', el.dataset.id, 'المصروف'),
  addBill: () => billSheet(), editBill: el => billSheet(db.bills.find(x => x.id === el.dataset.id)), delBill: el => drop('bills', el.dataset.id, 'الالتزام'),
  payBill: el => payBill(el.dataset.id),
  addDebt: () => debtSheet(), editDebt: el => debtSheet(db.debts.find(x => x.id === el.dataset.id)), delDebt: el => drop('debts', el.dataset.id, 'الدين'),
  payDebt: el => payDebtSheet(db.debts.find(x => x.id === el.dataset.id)),
  editCash: cashSheet,
  addSubject: () => subjectSheet(), editSubject: el => subjectSheet(db.subjects.find(x => x.id === el.dataset.id)), delSubject: el => drop('subjects', el.dataset.id, 'المادة'),
  addAssess: el => assessSheet(null, el.dataset.subject || ''), editAssess: el => assessSheet(db.assess.find(x => x.id === el.dataset.id)), delAssess: el => drop('assess', el.dataset.id, 'التقييم'),
  editCollege: collegeSheet,
  setMode: el => { db.settings.mode = el.dataset.v; save(); applyTheme(); render(false); },
  setAccent: el => { db.settings.accent = el.dataset.v; save(); applyTheme(); render(false); },
  quickTheme: () => { const dark = document.documentElement.dataset.theme === 'dark'; db.settings.mode = dark ? 'light' : 'dark'; save(); applyTheme(); render(false); },
  reqNotif: async () => {
    if (!('Notification' in window)) return toast('المتصفح لا يدعم الإشعارات');
    const p = await Notification.requestPermission();
    toast(p === 'granted' ? 'تم تفعيل الإشعارات' : 'لم يتم منح الإذن'); render(false);
  },
  testAlarm: () => { chime(); notify('كده التنبيه شغال', 'هتوصلك تنبيهات المواعيد بالشكل ده', 'test'); },
  install: async () => { if (!deferredInstall) return; deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; render(false); },
  exportData,
  loadDemo: () => { seedDemo(); commit('تم تحميل الأمثلة'); },
  clearDemo: () => { clearDemo(); commit('تم مسح الأمثلة'); },
  clearAll: () => confirmSheet('مسح كل البيانات؟', 'هيتم حذف كل مواعيدك وفلوسك ودراستك من الجهاز ده نهائيًا. اعمل نسخة احتياطية الأول لو محتاجها.', 'امسح كل حاجة', () => { localStorage.removeItem(STORE); localStorage.removeItem('dayflow_seen'); db = load(); applyTheme(); location.hash = '#/home'; render(true); welcomeSheet(); })
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const f = A[el.dataset.act];
  if (f) { e.preventDefault(); f(el, e); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeSheet();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-act]') && !e.target.matches('button,input,a')) { e.preventDefault(); e.target.click(); }
});
document.addEventListener('change', e => {
  const s = e.target.dataset && e.target.dataset.set;
  if (!s) return;
  if (s === 'lead') db.settings.lead = +e.target.value;
  else if (s === 'sound') { db.settings.sound = e.target.checked; if (e.target.checked) chime(); }
  else if (s === 'name') db.settings.name = e.target.value.trim();
  else if (s === 'import') { importData(e.target.files[0]); e.target.value = ''; return; }
  save();
});
document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.set === 'name') { db.settings.name = e.target.value.trim(); save(); } });
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; if (ui.page === 'settings') render(false); });
matchMedia('(prefers-color-scheme: dark)').addEventListener && matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (db.settings.mode === 'auto') applyTheme(); });

/* ---------- الهيكل ---------- */
function buildShell() {
  const link = (p, cls = '') => `<a href="#/${p}" data-nav="${p}" class="${cls}">${icon(PAGES[p].ic, 20)}<span>${PAGES[p].t}</span></a>`;
  $('#app').innerHTML = `
  <div class="shell">
    <aside class="side">
      <div class="brand"><span class="mark" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M9 33a15 15 0 0 1 30 0" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/><circle cx="18" cy="21" r="4.2" fill="currentColor"/><path d="M8 40h32" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".35"/></svg></span><div><b>DayFlow</b><small>رتّب حياتك</small></div></div>
      <button class="btn primary new" data-act="addTask" data-date="${dk()}">${icon('plus', 18)}موعد جديد</button>
      <nav class="nav" aria-label="التنقل">${NAV_MAIN.map(p => link(p)).join('')}<i class="nav-sep"></i>${NAV_ACT.map(p => link(p)).join('')}<i class="nav-sep"></i>${NAV_LIFE.map(p => link(p)).join('')}</nav>
      <div class="side-foot">${link('settings')}<button class="nav-btn" data-act="quickTheme" aria-label="تبديل الوضع">${icon('sun', 20)}<span>تبديل الوضع</span></button></div>
    </aside>
    <div class="content">
      <header class="topbar"><div class="brand sm"><span class="mark" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M9 33a15 15 0 0 1 30 0" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/><circle cx="18" cy="21" r="4.2" fill="currentColor"/></svg></span><b>DayFlow</b></div><button class="icon-btn" data-act="quickTheme" aria-label="تبديل الوضع">${icon('sun', 20)}</button></header>
      <main id="main" class="main" tabindex="-1"></main>
    </div>
  </div>
  <nav class="bnav" aria-label="التنقل السريع">${link('home')}${link('schedule')}${link('money')}${link('study')}<button id="moreBtn" data-act="more">${icon('dots', 20)}<span>المزيد</span></button></nav>
  <button class="fab" data-act="addTask" data-date="${dk()}" aria-label="موعد جديد">${icon('plus', 26)}</button>
  <div id="toasts" aria-live="polite"></div>`;
}

/* ---------- تشغيل ---------- */
function tick() {
  const n = new Date(), c = $('#clk');
  if (c) { const t = t12(`${pad(n.getHours())}:${pad(n.getMinutes())}`).split(' '); c.textContent = t[0]; $('#clkp').textContent = t[1]; }
}
function init() {
  applyTheme();
  buildShell();
  const p = location.hash.replace(/^#\/?/, '');
  ui.page = PAGES[p] ? p : 'home';
  render(true);
  if (!db.settings.onboarded) setTimeout(welcomeSheet, 450);
  setInterval(tick, 5000);
  setInterval(() => {
    checkReminders();
    const busy = sheetEl || (document.activeElement && document.activeElement.matches('input,textarea,select'));
    if (!busy && ['home', 'schedule', 'gym', 'work', 'courses'].includes(ui.page)) render(false);
  }, 30000);
  checkReminders();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkReminders(); if (!sheetEl) render(false); } });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').then(r => { swReg = r; }).catch(() => {});
  }
}
document.addEventListener('DOMContentLoaded', init);
