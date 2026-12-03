'use strict';
/* ============================================================
   DayFlow — مكوّنات الواجهة: توست، نوافذ، حقول، حلقات
   ============================================================ */

/* ---------- توست مع تراجع ---------- */
function toast(msg, o = {}) {
  let box = $('#toasts');
  if (!box) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.innerHTML = `<span>${esc(msg)}</span>${o.action ? `<button type="button">${esc(o.action)}</button>` : ''}`;
  box.appendChild(el);
  while (box.children.length > 3) box.firstChild.remove();
  requestAnimationFrame(() => el.classList.add('in'));
  const kill = () => { el.classList.remove('in'); setTimeout(() => el.remove(), 260); };
  if (o.action) el.querySelector('button').onclick = () => { o.onAction && o.onAction(); kill(); };
  setTimeout(kill, o.ms || (o.action ? 6000 : 2800));
}

/* ---------- نوافذ سفلية ---------- */
let sheetEl = null, lastFocus = null;
function openSheet({ title, body, submit = 'حفظ', onSubmit, extra = '', danger = false, sub = '' }) {
  closeSheet(true);
  lastFocus = document.activeElement;
  const w = document.createElement('div');
  w.className = 'sheet-wrap';
  w.innerHTML = `<div class="sheet-bd" data-close></div>
  <form class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="sheet-grip"></div>
    <div class="sheet-h"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button type="button" class="icon-btn" data-close aria-label="إغلاق">${icon('x', 20)}</button></div>
    <div class="sheet-b">${body}</div>
    <div class="sheet-f">${extra}${submit ? `<button class="btn ${danger ? 'danger' : 'primary'} grow" type="submit" value="main">${submit}</button>` : ''}</div>
  </form>`;
  document.body.appendChild(w);
  document.body.classList.add('lock');
  requestAnimationFrame(() => w.classList.add('in'));
  const form = $('form', w);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const r = onSubmit ? onSubmit(new FormData(form), e.submitter && e.submitter.value, form) : true;
    if (r !== false) closeSheet();
  });
  w.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });
  if (matchMedia('(pointer:fine)').matches) {
    setTimeout(() => { const f = $('input:not([type=radio]):not([type=hidden]):not([type=file]),select,textarea', form); f && f.focus({ preventScroll: true }); }, 280);
  }
  sheetEl = w;
  return w;
}
function closeSheet(instant) {
  if (!sheetEl) return;
  const w = sheetEl; sheetEl = null;
  document.body.classList.remove('lock');
  if (instant) { w.remove(); return; }
  w.classList.remove('in'); w.classList.add('out');
  setTimeout(() => w.remove(), 260);
  if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
}
function confirmSheet(title, text, okLabel, fn) {
  openSheet({ title, body: `<p class="sheet-text">${text}</p>`, submit: okLabel, danger: true, onSubmit: () => { fn(); } });
}

/* ---------- حقول النماذج ---------- */
const fld = (label, name, o = {}) => `<label class="fld ${o.full ? 'full' : ''}"><span>${label}</span><input name="${name}" type="${o.type || 'text'}" value="${esc(o.value ?? '')}" ${o.required ? 'required' : ''} ${o.min != null ? `min="${o.min}"` : ''} ${o.max != null ? `max="${o.max}"` : ''} ${o.step ? `step="${o.step}"` : ''} ${o.ph ? `placeholder="${esc(o.ph)}"` : ''} ${o.num ? 'inputmode="decimal"' : ''} ${o.list ? `list="${o.list}"` : ''} autocomplete="off"></label>`;
const area = (label, name, value = '', full = true) => `<label class="fld ${full ? 'full' : ''}"><span>${label}</span><textarea name="${name}" rows="2">${esc(value)}</textarea></label>`;
const chips = (label, name, opts, val, full = true) => `<div class="fld ${full ? 'full' : ''}"><span>${label}</span><div class="chips" role="radiogroup">${opts.map(o => `<label class="chip" style="${o.c ? `--c:var(${o.c})` : ''}"><input type="radio" name="${name}" value="${esc(o.v)}" ${o.v === val ? 'checked' : ''}><span>${o.ic ? icon(o.ic, 16) : ''}${o.l}</span></label>`).join('')}</div></div>`;
const toggle = (label, name, on, hint = '') => `<label class="switch-row full"><span><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</span><input type="checkbox" name="${name}" ${on ? 'checked' : ''}><i class="switch" aria-hidden="true"></i></label>`;
const grid = body => `<div class="fgrid">${body}</div>`;

/* ---------- مكوّنات عرض ---------- */
const seg = (act, opts, val) => `<div class="seg" role="tablist">${opts.map(([v, l, n]) => `<button type="button" role="tab" aria-selected="${v === val}" data-act="${act}" data-v="${v}">${l}${n != null ? `<i>${n}</i>` : ''}</button>`).join('')}</div>`;

function ring(p, { size = 84, stroke = 9, label = '', sub = '', color = 'var(--accent)' } = {}) {
  const r = (size - stroke) / 2, C = 2 * Math.PI * r, c = size / 2;
  const off = C * (1 - Math.min(100, Math.max(0, p)) / 100);
  return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--line)" stroke-width="${stroke}"/><circle class="ring-v" cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-off="${off}" transform="rotate(-90 ${c} ${c})"/></svg><div class="ring-t"><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</div></div>`;
}

const tile = (ic, c, size = 22) => `<span class="tile" style="--c:var(${c})">${icon(ic, size)}</span>`;
const empty = (ic, text, btn = '') => `<div class="empty">${icon(ic, 26)}<p>${text}</p>${btn}</div>`;
const cntText = (n, kind) => kind === 'money' ? money(n) : kind === 'pct' ? Math.round(n) + '%' : kind === 'hrs' ? (Math.round(n * 10) / 10) + ' ساعة' : num(n);
const cnt = (n, kind = 'money') => `<b class="cnt" data-n="${n}" data-kind="${kind}">${cntText(n, kind)}</b>`;

function pageHead({ ic, c, title, sub = '', actions = '' }) {
  return `<header class="phead"><div class="phead-t">${ic ? tile(ic, c || '--accent', 24) : ''}<div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div></div><div class="phead-a">${actions}</div></header>`;
}

/* عنصر في جدول اليوم */
function agendaItem(t, { live = false, showDate = false } = {}) {
  const c = catOf(t.category);
  return `<div class="ag ${t.isDone ? 'done' : ''} ${live ? 'live' : ''}" style="--c:var(${c.c})" data-act="editTask" data-id="${t.id}" data-date="${t.date}" tabindex="0" role="button" aria-label="تعديل: ${esc(t.title)}">
    <button type="button" class="chk ${t.isDone ? 'on' : ''}" data-act="toggleDone" data-id="${t.id}" data-date="${t.date}" aria-pressed="${t.isDone}" aria-label="تم">${icon('check', 15)}</button>
    <div class="ag-time"><b>${t12(t.start).replace(/ .*/, '')}</b><span>${t12(t.start).split(' ')[1]}</span></div>
    <div class="ag-body"><strong>${esc(t.title)}</strong>
      <span>${icon(c.icon, 14)}${esc(t.category)} · ${fmtDur(dur(t))}${t.repeat !== 'once' ? ` · ${icon('repeat', 13)}${repeatText(t)}` : ''}${showDate ? ` · ${dayLabel(t.date)}` : ''}</span>
      ${t.note ? `<em>${esc(t.note)}</em>` : ''}
    </div>
    ${live ? '<span class="live-tag">دلوقتي</span>' : ''}
  </div>`;
}
