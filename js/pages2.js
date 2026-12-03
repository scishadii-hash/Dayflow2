'use strict';
/* ============================================================
   DayFlow — الفلوس، التعليم، الإعدادات
   ============================================================ */

/* ============================ الفلوس ============================ */
function monthChart() {
  const T = dk(), months = Array.from({ length: 6 }, (_, i) => addM(T, i - 5));
  const data = months.map(m => { const ym = m.slice(0, 7); return { m, i: sum(monthOf(db.income, ym)), e: sum(monthOf(db.expenses, ym)) }; });
  const max = Math.max(1, ...data.map(d => Math.max(d.i, d.e)));
  const any = data.some(d => d.i || d.e);
  if (!any) return empty('trend', 'سجّل دخلك ومصروفاتك وهيظهر الرسم هنا.');
  return `<div class="chart" role="img" aria-label="الدخل والمصروف آخر 6 شهور">${data.map(d => `<div class="cm"><div class="cb"><i class="bar inc" data-h="${d.i / max * 100}" style="height:0" title="الدخل ${money(d.i)}"></i><i class="bar exp" data-h="${d.e / max * 100}" style="height:0" title="المصروف ${money(d.e)}"></i></div><span>${F.ms.format(pd(d.m))}</span></div>`).join('')}</div>
  <div class="legend"><span><i class="lg inc"></i>دخل</span><span><i class="lg exp"></i>مصروف</span></div>`;
}
const billIcon = t => t === 'جمعية' ? 'coins' : t === 'قسط' ? 'layers' : 'calendar';

function billsTab() {
  const T = dk();
  const open = db.bills.filter(b => !b.paid).sort((a, b) => a.date.localeCompare(b.date));
  const paid = db.bills.filter(b => b.paid).sort((a, b) => (b.paidOn || b.date).localeCompare(a.paidOn || a.date)).slice(0, 4);
  const row = b => {
    const n = diffD(b.date, T), cls = n < 0 ? 'bad' : n <= 5 ? 'warn' : '';
    return `<div class="row" data-act="editBill" data-id="${b.id}" tabindex="0" role="button"><span class="tile sm" style="--c:var(${cls === 'bad' ? '--bad' : cls === 'warn' ? '--warn' : '--accent'})">${icon(billIcon(b.type), 20)}</span><div class="row-b"><strong>${esc(b.name)}</strong><span>${esc(b.type)} · ${F.dm.format(pd(b.date))}${b.monthly ? ' · شهري' : ''}</span></div><div class="row-e"><b>${money(b.amount)}</b><span class="pill ${cls}">${inLabel(n)}</span></div><button class="btn soft sm" data-act="payBill" data-id="${b.id}">سداد</button></div>`;
  };
  return (open.length ? `<div class="list">${open.map(row).join('')}</div>` : empty('calendar', 'مفيش التزامات مستنية. ضيف قسط أو جمعية وهنفكّرك قبلها بـ 5 أيام.', `<button class="btn primary sm" data-act="addBill">${icon('plus', 16)}التزام جديد</button>`))
    + (paid.length ? `<h3 class="sub-h">اتسدّد مؤخرًا</h3><div class="list quiet">${paid.map(b => `<div class="row" data-act="editBill" data-id="${b.id}" tabindex="0" role="button"><span class="tile sm" style="--c:var(--ok)">${icon('check', 20)}</span><div class="row-b"><strong>${esc(b.name)}</strong><span>${money(b.amount)} · ${b.paidOn ? F.dm.format(pd(b.paidOn)) : ''}</span></div><button class="btn ghost sm" data-act="payBill" data-id="${b.id}">تراجع</button></div>`).join('')}</div>` : '');
}
function incomeTab() {
  if (!db.income.length) return empty('arrowDown', 'لسه ما سجلتش أي دخل.', `<button class="btn primary sm" data-act="addIncome">${icon('plus', 16)}سجّل دخل</button>`);
  const byM = {};
  [...db.income].sort((a, b) => b.date.localeCompare(a.date)).forEach(x => (byM[x.date.slice(0, 7)] = byM[x.date.slice(0, 7)] || []).push(x));
  return Object.keys(byM).map(ym => `<h3 class="sub-h">${F.my.format(pd(ym + '-01'))}<b>${money(sum(byM[ym]))}</b></h3><div class="list">${byM[ym].map(x => `<div class="row" data-act="editIncome" data-id="${x.id}" tabindex="0" role="button"><span class="tile sm" style="--c:var(--ok)">${icon('arrowDown', 20)}</span><div class="row-b"><strong>${esc(x.note || 'دخل')}</strong><span>${F.dm.format(pd(x.date))}</span></div><div class="row-e"><b class="pos">+${money(x.amount)}</b></div></div>`).join('')}</div>`).join('');
}
function debtsTab() {
  if (!db.debts.length) return empty('layers', 'مفيش ديون مسجلة. ده كويس!', `<button class="btn soft sm" data-act="addDebt">${icon('plus', 16)}سجّل دين</button>`);
  return `<div class="debts">${db.debts.map(d => {
    const left = Math.max(0, d.amount - d.paid), p = d.amount ? d.paid / d.amount * 100 : 0;
    return `<div class="debt" data-act="editDebt" data-id="${d.id}" tabindex="0" role="button"><div class="debt-h"><strong>${esc(d.name)}</strong><b>${left ? money(left) : 'اتسدّد بالكامل'}</b></div><div class="bar-t"><i data-w="${p}" style="width:0"></i></div><div class="debt-f"><span>${money(d.paid)} من ${money(d.amount)}${d.note ? ' · ' + esc(d.note) : ''}</span>${left ? `<button class="btn soft sm" data-act="payDebt" data-id="${d.id}">سداد دفعة</button>` : ''}</div></div>`;
  }).join('')}</div>`;
}
function expensesTab() {
  const L = [...db.expenses].sort((a, b) => b.date.localeCompare(a.date));
  if (!L.length) return empty('arrowUp', 'مفيش مصروفات مسجلة. سداد الأقساط والديون بيتسجل هنا تلقائي.', `<button class="btn primary sm" data-act="addExpense">${icon('plus', 16)}سجّل مصروف</button>`);
  return `<div class="list">${L.map(x => { const linked = x.billId || x.debtId; return `<div class="row" ${linked ? '' : `data-act="editExpense" data-id="${x.id}" tabindex="0" role="button"`}><span class="tile sm" style="--c:var(--warn)">${icon('arrowUp', 20)}</span><div class="row-b"><strong>${esc(x.note || 'مصروف')}</strong><span>${F.dm.format(pd(x.date))}${linked ? ' · تلقائي' : ''}</span></div><div class="row-e"><b>−${money(x.amount)}</b></div></div>`; }).join('')}</div>`;
}

function pageMoney() {
  const T = dk(), w = wallet(), dl = debtLeft(), du = dueTotal(), net = w - dl - du;
  const soon = sum(db.bills.filter(b => !b.paid && diffD(b.date, T) <= 30));
  const short = soon - w;
  const tabs = [['bills', 'الالتزامات', db.bills.filter(b => !b.paid).length], ['income', 'الدخل', db.income.length], ['debts', 'الديون', db.debts.filter(d => d.amount > d.paid).length], ['expenses', 'المصروفات', db.expenses.length]];
  const body = { bills: billsTab, income: incomeTab, debts: debtsTab, expenses: expensesTab }[ui.moneyTab]();
  return pageHead({ ic: 'wallet', c: '--accent', title: 'الفلوس', sub: 'رصيدك ودخلك والتزاماتك', actions: `<button class="btn soft" data-act="addExpense">${icon('arrowUp', 18)}مصروف</button><button class="btn primary" data-act="addIncome">${icon('plus', 18)}دخل</button>` }) + `
  <section class="mhero">
    <div class="mh-main"><span class="m-l">المتاح الصافي</span><div class="mh-v ${net < 0 ? 'neg' : ''}">${cnt(net)}</div><p>الرصيد − الديون − الالتزامات اللي لسه ما اتسدّدتش</p></div>
    <div class="mh-side">
      <div class="mh-r"><span>${icon('wallet', 16)}في المحفظة</span><b>${money(w)}</b><button class="link" data-act="editCash">تعديل</button></div>
      <div class="mh-r"><span>${icon('layers', 16)}ديون باقية</span><b>${money(dl)}</b></div>
      <div class="mh-r"><span>${icon('calendar', 16)}التزامات قادمة</span><b>${money(du)}</b></div>
    </div>
  </section>
  ${short > 0 ? `<div class="alert">${icon('alert', 20)}<div><b>شد حيلك.</b> رصيدك مش مغطي التزامات الـ 30 يوم الجاية — ناقصك <b>${money(short)}</b>.</div></div>` : ''}
  <section class="panel"><div class="panel-h"><h2>آخر 6 شهور</h2></div>${monthChart()}</section>
  <section class="panel">
    <div class="panel-h wrap">${seg('moneyTab', tabs, ui.moneyTab)}<div class="phx">${ui.moneyTab === 'bills' ? `<button class="btn soft sm" data-act="addBill">${icon('plus', 16)}التزام</button>` : ui.moneyTab === 'debts' ? `<button class="btn soft sm" data-act="addDebt">${icon('plus', 16)}دين</button>` : ''}</div></div>
    ${body}
  </section>`;
}

/* ============================ التعليم ============================ */
function pageStudy() {
  const T = dk(), subs = db.subjects;
  const avgs = subs.map(s => subjectAvg(s.name)).filter(x => x != null);
  const overall = avgs.length ? avgs.reduce((a, b) => a + b, 0) / avgs.length : null;
  const up = db.assess.filter(a => a.grade == null && a.date >= T).sort((a, b) => a.date.localeCompare(b.date));
  const past = db.assess.filter(a => a.grade != null || a.date < T).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  const sessions = []; for (let i = 0; i < 7; i++) tasksOn(addD(T, i), 'المذاكرة').forEach(t => sessions.push(t));
  const row = a => { const n = diffD(a.date, T); return `<div class="row" data-act="editAssess" data-id="${a.id}" tabindex="0" role="button"><span class="tile sm" style="--c:var(--c-study)">${icon('target', 20)}</span><div class="row-b"><strong>${esc(a.subject)} — ${esc(a.type)}</strong><span>${F.dm.format(pd(a.date))}${a.outof ? ` · من ${a.outof}` : ''}</span></div>${a.grade != null ? `<div class="row-e"><b>${a.grade}/${a.outof}</b></div>` : `<span class="pill ${n <= 3 ? 'warn' : ''}">${inLabel(n)}</span>`}</div>`; };
  const subCards = subs.map(s => {
    const av = subjectAvg(s.name), L = db.assess.filter(a => a.subject === s.name).sort((a, b) => a.date.localeCompare(b.date));
    return `<article class="subj"><header><div><strong>${esc(s.name)}</strong><span>${esc(s.note || '')}</span></div>${ring(av ?? 0, { size: 64, stroke: 7, label: av != null ? Math.round(av) + '%' : '—', color: 'var(--c-study)' })}</header>
      <div class="subj-l">${L.length ? L.map(a => `<button type="button" class="sa" data-act="editAssess" data-id="${a.id}"><span>${esc(a.type)}</span><b>${a.grade != null ? `${a.grade}/${a.outof}` : F.dms.format(pd(a.date))}</b></button>`).join('') : '<p class="muted">مفيش تقييمات لسه</p>'}</div>
      <footer><button class="btn soft sm" data-act="addAssess" data-subject="${esc(s.name)}">${icon('plus', 15)}تقييم</button><button class="icon-btn sm" data-act="editSubject" data-id="${s.id}" aria-label="تعديل المادة">${icon('edit', 17)}</button></footer></article>`;
  }).join('');
  return pageHead({ ic: 'cap', c: '--c-study', title: 'التعليم', sub: 'موادك ودرجاتك ومواعيد التقييمات', actions: `<button class="btn soft" data-act="addTask" data-cat="المذاكرة" data-date="${T}">${icon('clock', 18)}جلسة مذاكرة</button><button class="btn primary" data-act="addSubject">${icon('plus', 18)}مادة</button>` }) + `
  <section class="metrics three" style="--c:var(--c-study)">
    <div class="m school" data-act="editCollege" tabindex="0" role="button"><span class="m-l">${icon('cap', 16)}الكلية</span><div class="m-v sm">${esc(db.settings.college) || 'حدّد كليتك'}</div><div class="m-s">${esc(db.settings.year) || 'والسنة الدراسية'} · <span class="link-i">تعديل</span></div></div>
    <div class="m"><span class="m-l">${icon('target', 16)}المتوسط العام</span><div class="m-v">${overall != null ? cnt(Math.round(overall), 'pct') : '<b>—</b>'}</div><div class="m-s">${avgs.length ? `من ${avgs.length} مواد` : 'سجّل درجات'}</div></div>
    <div class="m"><span class="m-l">${icon('bell', 16)}تقييم جاي</span><div class="m-v sm">${up[0] ? esc(up[0].subject) : '—'}</div><div class="m-s">${up[0] ? `${esc(up[0].type)} · ${inLabel(diffD(up[0].date, T))}` : 'مفيش مواعيد'}</div></div>
  </section>
  ${subs.length ? `<div class="subjgrid">${subCards}</div>` : `<section class="panel">${empty('cap', 'ضيف موادك الدراسية وتابع درجاتك.', `<button class="btn primary sm" data-act="addSubject">${icon('plus', 16)}ضيف مادة</button>`)}</section>`}
  <div class="cols even">
    <section class="panel"><div class="panel-h"><h2>مواعيد التقييمات</h2><button class="btn soft sm" data-act="addAssess">${icon('plus', 16)}تقييم</button></div>${up.length ? `<div class="list">${up.map(row).join('')}</div>` : empty('target', 'مفيش تقييمات جاية.')}${past.length ? `<h3 class="sub-h">اتسلّمت</h3><div class="list quiet">${past.map(row).join('')}</div>` : ''}</section>
    <section class="panel"><div class="panel-h"><h2>مذاكرة الأسبوع</h2></div>${sessions.length ? `<div class="agenda">${sessions.map(t => agendaItem(t, { showDate: true })).join('')}</div>` : empty('clock', 'مفيش جلسات مذاكرة مجدولة.', `<button class="btn primary sm" data-act="addTask" data-cat="المذاكرة" data-date="${T}">${icon('plus', 16)}جلسة جديدة</button>`)}</section>
  </div>`;
}

/* ============================ الإعدادات ============================ */
const ACCENTS = [{ v: 'brass', l: 'ذهبي', c: '#D8A94E' }, { v: 'emerald', l: 'زمردي', c: '#47C795' }, { v: 'violet', l: 'بنفسجي', c: '#A48BFA' }, { v: 'sky', l: 'سماوي', c: '#55AEFF' }, { v: 'rose', l: 'وردي', c: '#F06C97' }];
let deferredInstall = null;
function pageSettings() {
  const s = db.settings, perm = 'Notification' in window ? Notification.permission : 'unsupported';
  const permTxt = { granted: 'مفعّلة', denied: 'محظورة من المتصفح', default: 'لسه ما اتفعّلتش', unsupported: 'المتصفح مش بيدعمها' }[perm];
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  return pageHead({ ic: 'sliders', c: '--accent', title: 'الإعدادات', sub: 'شكل التطبيق والتنبيهات وبياناتك' }) + `
  <div class="setgrid">
  <section class="panel">
    <div class="panel-h"><h2>الشخصي</h2></div>
    <label class="fld"><span>اسمك</span><input data-set="name" value="${esc(s.name)}" placeholder="بيظهر في التحية" autocomplete="off"></label>
  </section>
  <section class="panel">
    <div class="panel-h"><h2>المظهر</h2></div>
    <div class="set-r"><span>الوضع</span>${seg('setMode', [['dark', 'داكن'], ['light', 'فاتح'], ['auto', 'تلقائي']], s.mode)}</div>
    <div class="set-r col"><span>لون التطبيق</span><div class="swatches" role="radiogroup" aria-label="لون التطبيق">${ACCENTS.map(a => `<button type="button" class="sw ${s.accent === a.v ? 'on' : ''}" style="--sw:${a.c}" data-act="setAccent" data-v="${a.v}" role="radio" aria-checked="${s.accent === a.v}" aria-label="${a.l}"><i></i><small>${a.l}</small></button>`).join('')}</div></div>
  </section>
  <section class="panel">
    <div class="panel-h"><h2>التنبيهات</h2><span class="pill ${perm === 'granted' ? 'ok' : ''}">${permTxt}</span></div>
    <div class="set-r"><span>نبّهني قبل الموعد</span><select data-set="lead" class="sel">${[10, 15, 30, 45, 60].map(m => `<option value="${m}" ${s.lead === m ? 'selected' : ''}>${m} دقيقة</option>`).join('')}</select></div>
    <label class="set-r"><span>صوت التنبيه</span><input type="checkbox" data-set="sound" ${s.sound ? 'checked' : ''}><i class="switch" aria-hidden="true"></i></label>
    <div class="set-a"><button class="btn primary sm" data-act="reqNotif">فعّل الإشعارات</button><button class="btn soft sm" data-act="testAlarm">جرّب الصوت</button></div>
    <p class="note">التنبيهات بتشتغل والتطبيق مفتوح أو شغال في الخلفية. المتصفحات مبتضمنش تنبيهات دقيقة والتطبيق مقفول تمامًا من غير خادم Push.</p>
  </section>
  <section class="panel">
    <div class="panel-h"><h2>التطبيق</h2></div>
    ${standalone ? `<p class="note ok">${icon('check', 16)}التطبيق متثبّت على جهازك.</p>` : deferredInstall ? `<div class="set-a"><button class="btn primary sm" data-act="install">${icon('download', 16)}ثبّت التطبيق</button></div>` : `<p class="note">لتثبيته: من قائمة المتصفح اختار «إضافة إلى الشاشة الرئيسية» (على الآيفون: زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»). لازم يتفتح من رابط HTTPS.</p>`}
  </section>
  <section class="panel wide">
    <div class="panel-h"><h2>بياناتك</h2><span class="muted">محفوظة على جهازك فقط</span></div>
    <div class="set-a">
      <button class="btn soft" data-act="exportData">${icon('download', 18)}نسخة احتياطية</button>
      <label class="btn soft">${icon('upload', 18)}استرجاع نسخة<input type="file" accept="application/json" hidden data-set="import"></label>
      ${hasDemo() ? `<button class="btn soft" data-act="clearDemo">${icon('trash', 18)}امسح الأمثلة</button>` : `<button class="btn soft" data-act="loadDemo">${icon('spark', 18)}حمّل أمثلة</button>`}
      <button class="btn danger-soft" data-act="clearAll">${icon('trash', 18)}مسح كل البيانات</button>
    </div>
  </section>
  </div>`;
}
