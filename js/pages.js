'use strict';
/* ============================================================
   DayFlow — الصفحات: اليوم، الجدول، الأنشطة
   ============================================================ */
const ui = { page: 'home', sel: dk(), mode: 'week', moneyTab: 'bills' };

const greet = () => {
  const h = new Date().getHours();
  const g = h < 5 ? 'لسه صاحي؟' : h < 12 ? 'صباح الخير' : h < 18 ? 'نهارك سعيد' : 'مساء الخير';
  const n = (db.settings.name || '').trim();
  return n ? `${g} يا ${esc(n)}` : g;
};

/* ---------- القادم ---------- */
function nextUp() {
  const today = dk(), nm = nowMin();
  const L = tasksOn(today).filter(t => !t.isDone);
  const live = L.find(t => mins(t.start) <= nm && nm < endMin(t));
  if (live) return { kind: 'live', t: live, left: endMin(live) - nm };
  const nx = L.find(t => mins(t.start) > nm);
  if (nx) return { kind: 'next', t: nx, inM: mins(nx.start) - nm };
  for (let i = 1; i <= 30; i++) { const d = addD(today, i), l = tasksOn(d); if (l.length) return { kind: 'later', t: l[0], date: d }; }
  return null;
}
function nextLine() {
  const n = nextUp();
  if (!n) return `<span class="nx-dot idle"></span><span>مفيش مواعيد جاية — ابدأ بإضافة أول موعد</span>`;
  const c = catOf(n.t.category);
  if (n.kind === 'live') return `<span class="nx-dot live" style="--c:var(${c.c})"></span><span>دلوقتي: <b>${esc(n.t.title)}</b> · باقي ${spanTxt(n.left)}</span>`;
  if (n.kind === 'next') return `<span class="nx-dot" style="--c:var(${c.c})"></span><span>الجاي: <b>${esc(n.t.title)}</b> · بعد ${spanTxt(n.inM)}</span>`;
  return `<span class="nx-dot" style="--c:var(${c.c})"></span><span>الجاي: <b>${esc(n.t.title)}</b> · ${dayLabel(n.date)} ${t12(n.t.start)}</span>`;
}

/* ---------- شريط اليوم (العنصر المميّز) ---------- */
function ribbon(date) {
  const L = tasksOn(date);
  if (!L.length) return `<div class="ribbon-empty">${icon('calendar', 22)}<span>اليوم فاضي لحد دلوقتي</span><button class="btn soft sm" data-act="addTask" data-date="${date}">${icon('plus', 16)}ضيف موعد</button></div>`;
  let s = 5 * 60, e = 24 * 60;
  L.forEach(t => { s = Math.min(s, Math.floor(mins(t.start) / 60) * 60); e = Math.max(e, Math.ceil(endMin(t) / 60) * 60); });
  e = Math.min(e, 1440);
  const span = e - s, lanes = [];
  const blocks = L.map((t, i) => {
    const a = mins(t.start), b = endMin(t);
    let lane = lanes.findIndex(x => x <= a);
    if (lane < 0) { lane = lanes.length; lanes.push(0); }
    lanes[lane] = b;
    const c = catOf(t.category);
    const w = Math.max((b - a) / span * 100, 2.4);
    return `<div class="rb ${t.isDone ? 'done' : ''}" style="--i:${i};--c:var(${c.c});inset-inline-start:${(a - s) / span * 100}%;width:${w}%;top:${lane * 42}px" data-act="editTask" data-id="${t.id}" data-date="${t.date}" title="${esc(t.title)} · ${t12(t.start)} – ${t12(t.end)}" tabindex="0" role="button"><span>${w > 9 ? esc(t.title) : ''}</span></div>`;
  }).join('');
  let ticks = '';
  for (let h = Math.ceil(s / 180) * 3; h * 60 <= e; h += 3) ticks += `<i class="tick" style="inset-inline-start:${(h * 60 - s) / span * 100}%"><span>${hr12(h)}</span></i>`;
  const nm = nowMin();
  const now = date === dk() && nm >= s && nm <= e ? `<i class="now" style="inset-inline-start:${(nm - s) / span * 100}%"></i>` : '';
  return `<div class="ribbon" style="--h:${lanes.length * 42 + 4}px"><div class="rtrack">${ticks}${blocks}${now}</div><div class="raxis">${ticks}</div></div>`;
}

/* ---------- القادم قريبًا ---------- */
function radar() {
  const T = dk(), items = [];
  const tk = [];
  for (let i = 1; i <= 7; i++) { const d = addD(T, i); tasksOn(d).forEach(t => tk.push({ date: d, time: t.start, title: t.title, sub: `${t12(t.start)} · ${t.category}`, ic: catOf(t.category).icon, c: catOf(t.category).c, act: `data-act="editTask" data-id="${t.id}" data-date="${d}"` })); }
  items.push(...tk.slice(0, 4));
  db.bills.filter(b => !b.paid && diffD(b.date, T) <= 14).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3)
    .forEach(b => items.push({ date: b.date, time: '00:00', title: b.name, sub: `${b.type} · ${money(b.amount)}`, ic: 'wallet', c: '--warn', act: 'data-act="goMoney"' }));
  db.assess.filter(a => a.grade == null && diffD(a.date, T) >= 0 && diffD(a.date, T) <= 21).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3)
    .forEach(a => items.push({ date: a.date, time: '00:00', title: `${a.subject} — ${a.type}`, sub: 'تقييم', ic: 'cap', c: '--c-study', act: 'data-act="goStudy"' }));
  items.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  if (!items.length) return empty('bell', 'مفيش حاجة جاية خلال الأيام الجاية');
  return items.slice(0, 8).map(it => {
    const n = diffD(it.date, T);
    return `<div class="rd" ${it.act} tabindex="0" role="button" style="--c:var(${it.c})"><span class="rd-i">${icon(it.ic, 18)}</span><div class="rd-b"><strong>${esc(it.title)}</strong><span>${esc(it.sub)}</span></div><span class="pill ${n < 0 ? 'bad' : n <= 1 ? 'warn' : ''}">${inLabel(n)}</span></div>`;
  }).join('');
}

/* ---------- حاجة الأسبوع ---------- */
function weekBars() {
  const ws = wkStart(dk()), T = dk();
  let tot = 0, dn = 0;
  const cols = Array.from({ length: 7 }, (_, i) => {
    const d = addD(ws, i), L = tasksOn(d), done = L.filter(t => t.isDone).length;
    tot += L.length; dn += done;
    const h = L.length ? Math.max(12, L.length / 6 * 100) : 0, f = L.length ? done / L.length * 100 : 0;
    return `<div class="wk ${d === T ? 'today' : ''}" title="${WD[pd(d).getDay()]}: ${done} من ${L.length}"><div class="wk-bar"><div class="wk-fill" style="height:${Math.min(h, 100)}%"><i style="height:${f}%"></i></div></div><span>${WDS[pd(d).getDay()]}</span></div>`;
  }).join('');
  return { html: `<div class="wk-grid">${cols}</div>`, tot, dn };
}

/* ============================ اليوم ============================ */
function pageHome() {
  const T = dk(), L = tasksOn(T), done = L.filter(t => t.isDone).length, nm = nowMin();
  const ym = T.slice(0, 7), inc = sum(monthOf(db.income, ym)), net = netAvailable();
  const bill = db.bills.filter(b => !b.paid).sort((a, b) => a.date.localeCompare(b.date))[0];
  const nw = new Date();
  const wk = weekBars();
  return `
  <section class="hero">
    <div class="hero-top">
      <div class="hero-t">
        <p class="greet">${greet()}</p>
        <h1>${WD[nw.getDay()]} ${F.dm.format(nw)}</h1>
        <div class="nextline">${nextLine()}</div>
      </div>
      <div class="clock" aria-label="الساعة"><b id="clk">${t12(`${pad(nw.getHours())}:${pad(nw.getMinutes())}`).split(' ')[0]}</b><span id="clkp">${nw.getHours() >= 12 ? 'م' : 'ص'}</span></div>
    </div>
    ${ribbon(T)}
  </section>

  <section class="metrics">
    <div class="m"><span class="m-l">${icon('check', 16)}مواعيد النهارده</span><div class="m-v">${cnt(done, 'int')}<small>من ${L.length}</small></div><div class="m-s">${L.length ? (done === L.length ? 'خلّصت يومك' : `فاضل ${L.length - done}`) : 'يوم فاضي'}</div></div>
    <div class="m"><span class="m-l">${icon('arrowDown', 16)}دخل الشهر</span><div class="m-v">${cnt(inc)}</div><div class="m-s">${F.m.format(nw)}</div></div>
    <div class="m"><span class="m-l">${icon('wallet', 16)}المتاح الصافي</span><div class="m-v ${net < 0 ? 'neg' : ''}">${cnt(net)}</div><div class="m-s">بعد الديون والالتزامات</div></div>
    <div class="m"><span class="m-l">${icon('clock', 16)}أقرب التزام</span><div class="m-v">${bill ? cnt(bill.amount) : '<b>—</b>'}</div><div class="m-s">${bill ? `${esc(bill.name)} · ${inLabel(diffD(bill.date, T))}` : 'مفيش التزامات'}</div></div>
  </section>

  <div class="cols">
    <div class="stack"><section class="panel">
      <div class="panel-h"><h2>جدول النهارده</h2><button class="btn soft sm" data-act="addTask" data-date="${T}">${icon('plus', 16)}موعد جديد</button></div>
      <div class="agenda">${L.length ? L.map(t => agendaItem(t, { live: !t.isDone && mins(t.start) <= nm && nm < endMin(t) })).join('') : empty('calendar', 'مفيش مواعيد النهارده. خلّي يومك مرتّب وضيف أول موعد.', `<button class="btn primary sm" data-act="addTask" data-date="${T}">${icon('plus', 16)}ضيف موعد</button>`)}</div>
    </section>
    <section class="panel">
        <div class="panel-h"><h2>الأسبوع</h2><span class="muted">${wk.dn} من ${wk.tot} اتنفّذوا</span></div>
        ${wk.html}
    </section></div>
    <section class="panel">
      <div class="panel-h"><h2>قريبًا</h2></div>
      <div class="radar">${radar()}</div>
    </section>
  </div>`;
}

/* ============================ الجدول ============================ */
function dots(d) {
  const cs = [...new Set(tasksOn(d).map(t => t.category))].slice(0, 3);
  return cs.length ? `<span class="dots">${cs.map(c => `<i style="--c:var(${catOf(c).c})"></i>`).join('')}</span>` : '<span class="dots"></span>';
}
function pageSchedule() {
  const sel = ui.sel, T = dk();
  let view = '', label = '';
  if (ui.mode === 'week') {
    const ws = wkStart(sel), we = addD(ws, 6);
    label = `${F.dm.format(pd(ws))} – ${F.dm.format(pd(we))}`;
    view = `<div class="weekstrip">${Array.from({ length: 7 }, (_, i) => {
      const d = addD(ws, i), n = tasksOn(d).length;
      return `<button type="button" class="day ${d === sel ? 'sel' : ''} ${d === T ? 'today' : ''}" data-act="selDate" data-date="${d}" aria-pressed="${d === sel}"><small>${WDS[pd(d).getDay()]}</small><b>${pd(d).getDate()}</b>${dots(d)}<em>${n ? n + ' موعد' : ''}</em></button>`;
    }).join('')}</div>`;
  } else {
    const first = pd(sel); first.setDate(1);
    const off = (first.getDay() + 1) % 7, total = dim(first.getFullYear(), first.getMonth());
    label = F.my.format(first);
    const head = WDS.map((_, i) => WDS[(i + 6) % 7]).map(w => `<span class="mh">${w}</span>`).join('');
    let cells = '';
    for (let i = 0; i < off; i++) cells += '<span class="mc void"></span>';
    for (let n = 1; n <= total; n++) {
      const d = dk(new Date(first.getFullYear(), first.getMonth(), n));
      cells += `<button type="button" class="mc ${d === sel ? 'sel' : ''} ${d === T ? 'today' : ''}" data-act="selDate" data-date="${d}" aria-pressed="${d === sel}"><b>${n}</b>${dots(d)}</button>`;
    }
    view = `<div class="monthgrid">${head}${cells}</div>`;
  }
  const L = tasksOn(sel), nm = nowMin();
  return pageHead({ ic: 'calendar', c: '--accent', title: 'جدولي', sub: 'كل مواعيدك في مكان واحد', actions: `<button class="btn primary" data-act="addTask" data-date="${sel}">${icon('plus', 18)}موعد جديد</button>` }) + `
  <section class="panel cal">
    <div class="cal-bar">
      ${seg('calMode', [['week', 'أسبوع'], ['month', 'شهر']], ui.mode)}
      <div class="cal-nav"><button class="icon-btn" data-act="calPrev" aria-label="السابق">${icon('chevR', 20)}</button><strong>${label}</strong><button class="icon-btn" data-act="calNext" aria-label="التالي">${icon('chevL', 20)}</button></div>
      <button class="btn soft sm" data-act="calToday">النهارده</button>
    </div>
    ${view}
  </section>
  <section class="panel">
    <div class="panel-h"><div><h2>${dayLabel(sel)}</h2><span class="muted">${WD[pd(sel).getDay()]} ${F.dm.format(pd(sel))} · ${L.length ? L.length + ' موعد' : 'مفيش مواعيد'}</span></div><button class="btn soft sm" data-act="addTask" data-date="${sel}">${icon('plus', 16)}إضافة</button></div>
    <div class="agenda">${L.length ? L.map(t => agendaItem(t, { live: sel === T && !t.isDone && mins(t.start) <= nm && nm < endMin(t) })).join('') : empty('calendar', 'اليوم ده فاضي.', `<button class="btn primary sm" data-act="addTask" data-date="${sel}">${icon('plus', 16)}ضيف موعد</button>`)}</div>
  </section>`;
}

/* ============================ الأنشطة (چيم / شغل / كورسات) ============================ */
const CAT_INFO = {
  gym: { sub: 'جلسات التمرين وهدفك الأسبوعي', add: 'جلسة جديدة', empty: 'لسه ما حطتش خطة تمرين.' },
  work: { sub: 'ساعات الشغل والتسليمات ودخلك', add: 'موعد شغل', empty: 'لسه ما سجلتش مواعيد شغل.' },
  courses: { sub: 'محاضرات الكورسات اللي بتتابعها', add: 'محاضرة جديدة', empty: 'ضيف الكورسات اللي بتذاكرها.' }
};
function pageCat(page) {
  const cat = CATS.find(c => c.page === page), info = CAT_INFO[page], T = dk(), ws = wkStart(T), nm = nowMin();
  const days = Array.from({ length: 7 }, (_, i) => addD(ws, i));
  const occ = days.map(d => tasksOn(d, cat.key));
  const flat = occ.flat(), doneN = flat.filter(t => t.isDone).length;
  const hours = sum(flat, dur) / 60;
  let nx = null;
  for (let i = 0; i < 60 && !nx; i++) { const d = addD(T, i); nx = tasksOn(d, cat.key).find(t => i > 0 || mins(t.start) + dur(t) > nm); if (nx) nx = { ...nx, date: d }; }
  const goal = db.settings.gymGoal, gp = Math.min(100, doneN / goal * 100);
  const series = db.tasks.filter(t => t.category === cat.key).sort((a, b) => a.title.localeCompare(b.title, 'ar'));
  const cells = `
    <div class="m"><span class="m-l">${icon('check', 16)}الأسبوع ده</span><div class="m-v">${cnt(doneN, 'int')}<small>من ${flat.length}</small></div><div class="m-s">${flat.length ? 'منجز' : 'مفيش مواعيد'}</div></div>
    <div class="m"><span class="m-l">${icon('clock', 16)}الساعات</span><div class="m-v">${cnt(Math.round(hours * 10) / 10, 'hrs')}</div><div class="m-s">مجدولة الأسبوع ده</div></div>
    <div class="m wide"><span class="m-l">${icon('target', 16)}الجاي</span><div class="m-v sm">${nx ? esc(nx.title) : '—'}</div><div class="m-s">${nx ? `${dayLabel(nx.date)} · ${t12(nx.start)}` : 'مفيش حاجة جاية'}</div></div>
    ${page === 'gym' ? `<div class="m goal"><div><span class="m-l">${icon('flame', 16)}هدف الأسبوع</span><div class="m-s">${doneN >= goal ? 'حققت الهدف' : `فاضل ${goal - doneN} جلسة`}</div><button class="link" data-act="gymGoal">تعديل الهدف</button></div>${ring(gp, { size: 72, stroke: 8, label: `${doneN}/${goal}`, color: 'var(--c-gym)' })}</div>` : ''}`;
  const board = days.map((d, i) => `<div class="bd ${d === T ? 'today' : ''}"><div class="bd-h"><b>${WD[pd(d).getDay()]}</b><span>${pd(d).getDate()}</span></div>${occ[i].length ? occ[i].map(t => `<button type="button" class="bi ${t.isDone ? 'done' : ''}" style="--c:var(${cat.c})" data-act="editTask" data-id="${t.id}" data-date="${d}"><b>${t12(t.start)}</b><span>${esc(t.title)}</span></button>`).join('') : '<span class="bd-e">—</span>'}</div>`).join('');
  let extra = '';
  if (page === 'work') {
    const ym = T.slice(0, 7), mi = sum(monthOf(db.income, ym));
    extra = `<section class="panel inc-panel"><div><span class="m-l">${icon('coins', 16)}دخلك الشهر ده</span><div class="m-v">${cnt(mi)}</div></div><div class="inc-a"><button class="btn primary" data-act="addIncome">${icon('plus', 18)}سجّل دخل</button><a class="btn soft" href="#/money">كل الفلوس</a></div></section>`;
  }
  return pageHead({ ic: cat.icon, c: cat.c, title: cat.key, sub: info.sub, actions: `<button class="btn primary" data-act="addTask" data-cat="${cat.key}" data-date="${T}">${icon('plus', 18)}${info.add}</button>` }) + `
  <section class="metrics ${page === 'gym' ? 'four' : 'three'}" style="--c:var(${cat.c})">${cells}</section>
  ${extra}
  <section class="panel"><div class="panel-h"><h2>أسبوعك</h2><span class="muted">${F.dms.format(pd(ws))} – ${F.dms.format(pd(addD(ws, 6)))}</span></div><div class="board">${board}</div></section>
  <section class="panel"><div class="panel-h"><h2>الخطة</h2><span class="muted">${series.length ? series.length + ' موعد' : ''}</span></div>
    ${series.length ? `<div class="list">${series.map(t => `<div class="row" data-act="editTask" data-id="${t.id}" data-date="${t.date}" tabindex="0" role="button">${tile(cat.icon, cat.c, 20)}<div class="row-b"><strong>${esc(t.title)}</strong><span>${repeatText(t)} · ${t12(t.start)} – ${t12(t.end)}${t.note ? ' · ' + esc(t.note) : ''}</span></div>${t.repeat !== 'once' ? `<span class="pill">${icon('repeat', 13)}${REPEATS.find(r => r.v === t.repeat).l}</span>` : ''}${icon('chevL', 18, 'row-go')}</div>`).join('')}</div>` : empty(cat.icon, info.empty, `<button class="btn primary sm" data-act="addTask" data-cat="${cat.key}" data-date="${T}">${icon('plus', 16)}${info.add}</button>`)}
  </section>`;
}
