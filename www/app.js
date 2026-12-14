'use strict';
/* Versie: verhoog bij elke wijziging */
const APP_VERSION = '1.1';
const APP_DATE = '2026-12-14';

/* ============ Kleuren voor de soorten afspraken ============
   15 kleuren: donkere (met witte letters) en pastel (met donkere letters in dezelfde tint).
   Elke kleur: [vlak, letters]. Een soort kan ook een eigen kleur hebben ('#rrggbb'). */
const COLORS = {
  bordeaux:   { name: 'Bordeaux',    c: ['#7B1E34', '#FFFFFF'] },
  roze:       { name: 'Roze',        c: ['#F2C9D3', '#6E1A2E'] },
  nachtblauw: { name: 'Nachtblauw',  c: ['#24456B', '#FFFFFF'] },
  lichtblauw: { name: 'Lichtblauw',  c: ['#C9DDF0', '#21476E'] },
  bosgroen:   { name: 'Bosgroen',    c: ['#2E5E45', '#FFFFFF'] },
  mint:       { name: 'Mint',        c: ['#C8E6D4', '#22553A'] },
  roest:      { name: 'Roest',       c: ['#A8481B', '#FFFFFF'] },
  perzik:     { name: 'Perzik',      c: ['#F8D5BE', '#8A3D14'] },
  aubergine:  { name: 'Aubergine',   c: ['#4E2E6E', '#FFFFFF'] },
  lila:       { name: 'Lila',        c: ['#DDD0F0', '#4A2E73'] },
  petrol:     { name: 'Petrol',      c: ['#1D5F63', '#FFFFFF'] },
  aqua:       { name: 'Aqua',        c: ['#C5E8E8', '#1D5458'] },
  antraciet:  { name: 'Antraciet',   c: ['#3A3F3C', '#FFFFFF'] },
  zandgeel:   { name: 'Zandgeel',    c: ['#F1E1AE', '#6B5410'] },
  salie:      { name: 'Salie',       c: ['#D9E2CF', '#3F5232'] },
};
// kleuren van versie 1.0 omzetten
const OLD_COLORS = { blauw: 'nachtblauw', groen: 'bosgroen', oranje: 'roest', paars: 'aubergine', oker: 'zandgeel', bruin: 'roest', grijs: 'antraciet' };
const darkMQ = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : { matches: false };
// eigen kleur: letters automatisch donker (zelfde tint) of wit, afhankelijk van hoe licht de kleur is
function inkFor(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  if (lum < 0.6) return '#FFFFFF';
  const dk = v => Math.round(v * 0.38).toString(16).padStart(2, '0');
  return '#' + dk(r) + dk(g) + dk(b);
}
const colorPair = key => {
  if (typeof key === 'string' && /^#[0-9a-f]{6}$/i.test(key)) return [key, inkFor(key)];
  return (COLORS[key] || COLORS[OLD_COLORS[key]] || COLORS.antraciet).c;
};
const cvars = key => { const [bg, ink] = colorPair(key); return `--c:${bg};--con:${ink}`; };

/* ============ Opslag ============ */
const KEY = 'agenda-app-v1';
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
/* events: { id, title, type, date:'JJJJ-MM-DD', endDate (t/m, alleen bij hele dag), allDay, start:'UU:MM', end:'UU:MM',
             repeat:'none'|'day'|'week'|'2week'|'month'|'year', until:'JJJJ-MM-DD'|'', skip:[datums], loc, note }
   types:  { id, name, color } */
const defaultTypes = () => ([
  { id: 'prive', name: 'Privé', color: 'bordeaux' },
  { id: 'werk', name: 'Werk', color: 'lichtblauw' },
  { id: 'familie', name: 'Familie', color: 'bosgroen' },
  { id: 'verjaardag', name: 'Verjaardag', color: 'roze' },
  { id: 'vrijetijd', name: 'Vrije tijd', color: 'zandgeel' },
]);
const seed = () => ({ version: 1, events: [], types: defaultTypes(), settings: {} });
let state;
try { state = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { state = seed(); }
function normalize() {
  if (!Array.isArray(state.events)) state.events = [];
  if (!Array.isArray(state.types) || !state.types.length) state.types = defaultTypes();
  state.settings = { ...(state.settings || {}) };
  // versie 1.1: nieuwe kleuren, 'Gezondheid' weg als er geen afspraken van zijn
  if (!state.settings.v11) {
    state.types.forEach(t => { if (OLD_COLORS[t.color]) t.color = OLD_COLORS[t.color]; });
    const gz = state.types.find(t => t.id === 'gezondheid');
    if (gz && state.types.length > 1 && !(state.events || []).some(e => e.type === 'gezondheid')) state.types = state.types.filter(t => t !== gz);
    state.settings.v11 = true;
  }
  state.events.forEach(e => { e.skip = Array.isArray(e.skip) ? e.skip : []; e.repeat = e.repeat || 'none'; e.until = e.until || ''; e.endDate = e.endDate || ''; });
}
normalize();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast('Opslaan mislukt'); } };
save();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

/* ============ Hulpfuncties ============ */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => iso(new Date());
const MONTHS = ['jan','feb','mrt','apr','mei','jun','jul','aug','sep','okt','nov','dec'];
const MONTHS_L = ['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'];
const DAYNAMES = ['maandag','dinsdag','woensdag','donderdag','vrijdag','zaterdag','zondag'];
const SHORT = ['ma','di','wo','do','vr','za','zo'];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const fmtDate = s => { const d = parseISO(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const fmtDateY = s => { const d = parseISO(s); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
const fmtLong = s => { const d = parseISO(s); return `${cap(DAYNAMES[wd(s) - 1])} ${d.getDate()} ${MONTHS_L[d.getMonth()]}`; };
const wd = s => (parseISO(s).getDay() + 6) % 7 + 1;            // 1 = maandag … 7 = zondag
const addDays = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return iso(d); };
const diffDays = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 864e5);
const weekStart = s => addDays(s, 1 - wd(s));
const weekNo = s => { const th = addDays(s, 4 - wd(s)); const y = parseISO(th).getFullYear(); return Math.floor(diffDays(`${y}-01-01`, th) / 7) + 1; };
const toMin = t => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + m; };
const fromMin = m => { m = Math.max(0, Math.min(23 * 60 + 59, m)); return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
const typeOf = id => state.types.find(t => t.id === id) || state.types[0];

/* ============ Wanneer valt een afspraak? ============ */
function startsOn(ev, d) {
  if (d < ev.date) return false;
  if (ev.until && d > ev.until) return false;
  if (ev.skip.includes(d)) return false;
  const n = diffDays(ev.date, d);
  switch (ev.repeat) {
    case 'day': return true;
    case 'week': return n % 7 === 0;
    case '2week': return n % 14 === 0;
    case 'month': return parseISO(d).getDate() === parseISO(ev.date).getDate();
    case 'year': { const a = parseISO(d), b = parseISO(ev.date); return a.getDate() === b.getDate() && a.getMonth() === b.getMonth(); }
    default: return n === 0;
  }
}
const spanLen = ev => (ev.allDay && ev.endDate && ev.endDate > ev.date) ? diffDays(ev.date, ev.endDate) : 0;
// geeft de begindatum van de keer dat deze afspraak op dag d valt (of null)
function occursOn(ev, d) {
  const len = spanLen(ev);
  for (let k = 0; k <= len; k++) { const s = addDays(d, -k); if (startsOn(ev, s)) return s; }
  return null;
}
function eventsOn(d, useFilter = true) {
  const out = [];
  for (const ev of state.events) {
    if (useFilter && filter !== 'all' && ev.type !== filter) continue;
    const occ = occursOn(ev, d);
    if (occ) out.push({ ev, occ, d });
  }
  return out.sort((a, b) => (b.ev.allDay - a.ev.allDay) || (spanLen(b.ev) - spanLen(a.ev)) ||
    (a.ev.allDay ? 0 : toMin(a.ev.start) - toMin(b.ev.start)) || a.ev.title.localeCompare(b.ev.title, 'nl'));
}
function timeText(o) {
  const ev = o.ev;
  if (ev.allDay) {
    const len = spanLen(ev);
    if (!len) return 'Hele dag';
    return `Hele dag · ${fmtDate(o.occ)} t/m ${fmtDate(addDays(o.occ, len))}`;
  }
  return ev.end && ev.end !== ev.start ? `${ev.start} – ${ev.end}` : ev.start;
}
const REPEATS = { none: 'Niet herhalen', day: 'Elke dag', week: 'Elke week', '2week': 'Elke 2 weken', month: 'Elke maand', year: 'Elk jaar' };

/* ============ Algemeen ============ */
let tab = 'week';
let weekOf = weekStart(today());
let filter = 'all';
let query = '';
let blockClick = 0;

function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), 1800); }
function openSheet(html, onMount) { $('#sheet-body').innerHTML = html; $('#sheet').classList.add('on'); $('#scrim').classList.add('on'); $('#sheet').scrollTop = 0; onMount && onMount($('#sheet-body')); }
function closeSheet() { $('#sheet').classList.remove('on'); $('#scrim').classList.remove('on'); }
$('#scrim').onclick = closeSheet;
document.querySelectorAll('nav.tabs button').forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); window.scrollTo(0, 0); });

const ICON = {
  left: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
};

function chipsHTML() {
  return `<div class="chips" id="chips">
    <button class="chip edit" data-manage aria-label="Soorten en kleuren beheren"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg></button>
    <button class="chip ${filter === 'all' ? 'on' : ''}" data-f="all">Alles</button>
    ${state.types.map(t => `<button class="chip t ${filter === t.id ? 'on' : ''}" data-f="${esc(t.id)}" style="${cvars(t.color)}"><i class="dot"></i>${esc(t.name)}</button>`).join('')}
    <button class="chip add" data-manage>+ Soort</button>
  </div>`;
}
function bindChips(root) {
  root.querySelectorAll('#chips .chip[data-f]').forEach(c => c.onclick = () => { filter = filter === c.dataset.f ? 'all' : c.dataset.f; render(); });
  root.querySelectorAll('#chips [data-manage]').forEach(b => b.onclick = b.classList.contains('add') ? () => openType(null, true) : openTypes);
}

/* ============ Week ============ */
function weekTitle(ws) {
  const a = parseISO(ws), b = parseISO(addDays(ws, 6));
  if (a.getMonth() === b.getMonth()) return `${cap(MONTHS_L[a.getMonth()])} ${a.getFullYear()}`;
  if (a.getFullYear() === b.getFullYear()) return `${cap(MONTHS[a.getMonth()])} – ${MONTHS[b.getMonth()]} ${b.getFullYear()}`;
  return `${cap(MONTHS[a.getMonth()])} ${a.getFullYear()} – ${MONTHS[b.getMonth()]} ${b.getFullYear()}`;
}
function evHTML(o, d) {
  const ev = o.ev, t = typeOf(ev.type);
  const tm = ev.allDay ? '' : `<span class="tm">${ev.start}</span>`;
  return `<div class="ev ${ev.allDay ? 'ad' : ''}" style="${cvars(t.color)}" data-ev="${ev.id}" data-occ="${o.occ}" data-d="${d}">${tm}<span class="tt">${esc(ev.title)}</span></div>`;
}
function renderWeek() {
  const v = $('#v-week'), ws = weekOf, t = today();
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  $('#title').textContent = weekTitle(ws);
  const thisWeek = ws === weekStart(t);
  $('#hdr-actions').innerHTML = `<span style="display:flex;gap:6px;align-items:center">
    <button class="todaybtn" id="w-today" ${thisWeek ? 'hidden' : ''}>Vandaag</button>
    <button class="iconbtn add" id="w-add" aria-label="Nieuwe afspraak">${ICON.plus}</button></span>`;
  const cells = days.map((d, i) => {
    const dd = parseISO(d), list = eventsOn(d);
    const showMonth = dd.getDate() === 1 || i === 0;
    const pos = i < 4 ? `grid-column:1;grid-row:${i * 3 + 1} / span 3` : `grid-column:2;grid-row:${(i - 4) * 4 + 1} / span 4`;
    return `<div class="dcell ${i >= 5 ? 'weekend' : ''} ${d === t ? 'today' : ''} ${d < t ? 'past' : ''}" style="${pos}" data-day="${d}">
      <div class="dhead"><span>${SHORT[i]}</span><b>${dd.getDate()}</b>${showMonth ? `<small>${MONTHS[dd.getMonth()]}</small>` : ''}</div>
      <div class="evs">${list.map(o => evHTML(o, d)).join('')}</div>
    </div>`;
  }).join('');
  const total = state.events.length;
  v.innerHTML = `
    <div class="weekbar">
      <button class="iconbtn" id="w-prev" aria-label="Vorige week">${ICON.left}</button>
      <div class="mid"><div class="lbl">Week ${weekNo(ws)}</div><div class="k num">${fmtDate(ws)} – ${fmtDate(addDays(ws, 6))}</div></div>
      <button class="iconbtn" id="w-next" aria-label="Volgende week">${ICON.right}</button>
    </div>
    ${chipsHTML()}
    <div class="wgrid" id="wgrid">${cells}</div>
    ${total ? '' : '<div class="hintline">Tik op een dag om een afspraak te maken</div>'}`;
  bindChips(v);
  $('#w-prev').onclick = () => { weekOf = addDays(weekOf, -7); render(); };
  $('#w-next').onclick = () => { weekOf = addDays(weekOf, 7); render(); };
  $('#w-today').onclick = () => { weekOf = weekStart(today()); render(); };
  $('#w-add').onclick = () => openEvent({ date: days.includes(t) ? t : ws });
  const g = $('#wgrid');
  g.onclick = e => {
    if (Date.now() - blockClick < 450) return;
    const evEl = e.target.closest('[data-ev]');
    if (evEl) { const ev = state.events.find(x => x.id === evEl.dataset.ev); if (ev) openEvent({ ev, occ: evEl.dataset.occ }); return; }
    const cell = e.target.closest('[data-day]');
    if (cell) openDay(cell.dataset.day);
  };
  bindSwipe(g);
  requestAnimationFrame(fitCells);
}
// past niet alles in een dag? Dan '+2 meer'
function fitCells() {
  document.querySelectorAll('#wgrid .evs').forEach(box => {
    const evs = [...box.querySelectorAll('.ev')];
    box.querySelector('.more')?.remove();
    evs.forEach(e => e.hidden = false);
    if (box.scrollHeight <= box.clientHeight + 1) return;
    const more = document.createElement('div'); more.className = 'more'; box.appendChild(more);
    let hidden = 0;
    for (let i = evs.length - 1; i >= 0; i--) {
      evs[i].hidden = true; hidden++; more.textContent = `+${hidden} meer`;
      if (box.scrollHeight <= box.clientHeight + 1) break;
    }
  });
}
window.addEventListener('resize', () => { if (tab === 'week') fitCells(); });

// vegen naar links/rechts = andere week
function bindSwipe(el) {
  let x0 = 0, y0 = 0, dx = 0, active = false, lock = null;
  el.addEventListener('touchstart', e => {
    if (e.touches.length > 1) { active = false; return; }
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; active = true; lock = null; el.style.transition = 'none';
  }, { passive: true });
  el.addEventListener('touchmove', e => {
    if (!active) return;
    const x = e.touches[0].clientX - x0, y = e.touches[0].clientY - y0;
    if (lock === null && (Math.abs(x) > 8 || Math.abs(y) > 8)) lock = Math.abs(x) > Math.abs(y) ? 'x' : 'y';
    if (lock === 'x') { dx = x; el.style.transform = `translateX(${dx}px)`; el.style.opacity = 1 - Math.min(Math.abs(dx) / 700, .35); }
  }, { passive: true });
  const end = () => {
    if (!active) return; active = false;
    if (lock === 'x') blockClick = Date.now();
    if (lock === 'x' && Math.abs(dx) > 60) {
      const dir = dx < 0 ? 1 : -1;
      el.style.transition = 'transform .16s ease-in, opacity .16s';
      el.style.transform = `translateX(${dir > 0 ? -105 : 105}%)`; el.style.opacity = 0;
      setTimeout(() => {
        weekOf = addDays(weekOf, 7 * dir); render();
        const g = $('#wgrid'); g.style.transition = 'none'; g.style.transform = `translateX(${dir > 0 ? 105 : -105}%)`; g.style.opacity = 0;
        requestAnimationFrame(() => requestAnimationFrame(() => { g.style.transition = 'transform .2s ease-out, opacity .2s'; g.style.transform = 'none'; g.style.opacity = 1; }));
      }, 160);
    } else {
      el.style.transition = 'transform .2s ease, opacity .2s'; el.style.transform = 'none'; el.style.opacity = 1;
    }
  };
  el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
}
document.addEventListener('keydown', e => {
  if (tab !== 'week' || $('#sheet').classList.contains('on') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
  if (e.key === 'ArrowLeft') { weekOf = addDays(weekOf, -7); render(); }
  if (e.key === 'ArrowRight') { weekOf = addDays(weekOf, 7); render(); }
});

/* ============ Dag (sheet) ============ */
function itemHTML(o, opts = {}) {
  const ev = o.ev, t = typeOf(ev.type);
  const sub = [timeText(o), ev.loc ? esc(ev.loc) : '', ev.repeat !== 'none' ? REPEATS[ev.repeat].toLowerCase() : ''].filter(Boolean).join(' · ');
  return `<div class="item ${opts.past ? 'past' : ''}" style="${cvars(t.color)}" data-ev="${ev.id}" data-occ="${o.occ}">
    <span class="bar"></span>
    <div class="main"><div class="t">${esc(ev.title)}</div><div class="s">${sub}</div>${ev.note ? `<div class="s note">${esc(ev.note)}</div>` : ''}</div>
    <span class="pill t">${esc(t.name)}</span>
  </div>`;
}
function openDay(d) {
  const list = eventsOn(d);
  const filtered = filter !== 'all' ? eventsOn(d, false).length - list.length : 0;
  openSheet(`<h2>${fmtLong(d)} <span style="color:var(--muted);font-weight:500;font-size:15px">${parseISO(d).getFullYear() !== new Date().getFullYear() ? parseISO(d).getFullYear() : ''}</span></h2>
    ${list.length ? `<div class="list" id="daylist">${list.map(o => itemHTML(o)).join('')}</div>` : '<div class="emptystate" style="padding:20px">Geen afspraken</div>'}
    ${filtered ? `<p class="hint" style="margin:10px 2px 0">${filtered} afspraak${filtered > 1 ? 'en' : ''} verborgen door het filter</p>` : ''}
    <div class="actions"><button class="btn ghost" id="d-close">Sluiten</button><button class="btn primary" id="d-add">+ Afspraak</button></div>`, root => {
    root.querySelector('#d-close').onclick = closeSheet;
    root.querySelector('#d-add').onclick = () => openEvent({ date: d });
    root.querySelectorAll('[data-ev]').forEach(it => it.onclick = () => { const ev = state.events.find(x => x.id === it.dataset.ev); if (ev) openEvent({ ev, occ: it.dataset.occ }); });
  });
}

/* ============ Afspraak maken / bewerken ============ */
function defaultTimes(date) {
  if (date === today()) { const n = new Date(); const s = Math.min(22 * 60, (n.getHours() + 1) * 60); return [fromMin(s), fromMin(s + 60)]; }
  return ['09:00', '10:00'];
}
// ctx: { date } voor nieuw, { ev, occ } voor bestaand, { copy } voor kopie
function openEvent(ctx) {
  const ev = ctx.ev, src = ev || ctx.copy;
  const occ = ctx.occ || (ev && ev.date);
  const date = ev ? occ : (ctx.copy ? ctx.copy.date : ctx.date);
  const [ds, de] = defaultTimes(date);
  const f = {
    title: src ? src.title : '', type: src ? src.type : (filter !== 'all' ? filter : state.types[0].id),
    allDay: src ? !!src.allDay : false, date,
    endDate: src && src.allDay && spanLen(src) ? addDays(date, spanLen(src)) : '',
    start: src && !src.allDay ? src.start : ds, end: src && !src.allDay ? (src.end || src.start) : de,
    repeat: src ? src.repeat : 'none', until: src ? src.until : '', loc: src ? src.loc || '' : '', note: src ? src.note || '' : '',
  };
  const typeChips = () => state.types.map(t => `<button type="button" class="chip t ${f.type === t.id ? 'on' : ''}" data-t="${esc(t.id)}" style="${cvars(t.color)}"><i class="dot"></i>${esc(t.name)}</button>`).join('');
  openSheet(`<h2>${ev ? 'Afspraak bewerken' : ctx.copy ? 'Kopie maken' : 'Nieuwe afspraak'}</h2>
    <div class="field"><label>Wat</label><input id="e-title" value="${esc(f.title)}" placeholder="Bijv. tandarts" autocomplete="off" enterkeyhint="done"></div>
    <div class="field"><label>Soort</label><div class="chips wrap" id="e-types">${typeChips()}</div></div>
    <label class="toggle">Hele dag<input type="checkbox" id="e-allday" ${f.allDay ? 'checked' : ''}></label>
    <div class="two">
      <div class="field"><label id="e-date-l">Datum</label><input type="date" id="e-date" value="${f.date}"></div>
      <div class="field" id="e-enddate-f"><label>t/m (meerdere dagen)</label><input type="date" id="e-enddate" value="${f.endDate}"></div>
    </div>
    <div class="two" id="e-times">
      <div class="field"><label>Begin</label><input type="time" id="e-start" value="${f.start}"></div>
      <div class="field"><label>Eind</label><input type="time" id="e-end" value="${f.end}"></div>
    </div>
    <div class="field"><label>Waar</label><input id="e-loc" value="${esc(f.loc)}" placeholder="Locatie (mag leeg)" autocomplete="off"></div>
    <div class="two">
      <div class="field"><label>Herhalen</label><select id="e-repeat">${Object.entries(REPEATS).map(([k, l]) => `<option value="${k}" ${f.repeat === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field" id="e-until-f"><label>Tot en met</label><input type="date" id="e-until" value="${f.until}"></div>
    </div>
    <div class="field"><label>Notitie</label><textarea id="e-note" placeholder="Mag leeg">${esc(f.note)}</textarea></div>
    <div class="actions">
      ${ev ? '<button class="btn danger" id="e-del">Verwijderen</button>' : ''}
      <button class="btn ghost" id="e-cancel">Annuleren</button>
      <button class="btn primary" id="e-save">Bewaren</button>
    </div>
    ${ev ? '<div style="text-align:center;margin-top:12px"><button class="linkbtn" id="e-copy">Kopiëren naar andere dag</button></div>' : ''}`, root => {
    const q = s => root.querySelector(s);
    const sync = () => {
      const ad = q('#e-allday').checked;
      q('#e-times').style.display = ad ? 'none' : '';
      q('#e-enddate-f').style.visibility = ad ? 'visible' : 'hidden';
      q('#e-until-f').style.visibility = q('#e-repeat').value === 'none' ? 'hidden' : 'visible';
    };
    sync();
    q('#e-allday').onchange = sync; q('#e-repeat').onchange = sync;
    q('#e-types').onclick = e => { const c = e.target.closest('[data-t]'); if (!c) return; f.type = c.dataset.t; q('#e-types').innerHTML = typeChips(); };
    // eindtijd schuift mee met begintijd
    let lastStart = q('#e-start').value;
    q('#e-start').onchange = () => {
      const s = q('#e-start').value; if (!s) return;
      const dur = Math.max(0, toMin(q('#e-end').value || lastStart) - toMin(lastStart));
      q('#e-end').value = fromMin(toMin(s) + (dur || 60)); lastStart = s;
    };
    q('#e-cancel').onclick = closeSheet;
    if (!ev) setTimeout(() => { if (!f.title) q('#e-title').focus(); }, 280);
    q('#e-title').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); q('#e-title').blur(); } };
    q('#e-save').onclick = () => {
      const data = {
        title: q('#e-title').value.trim(), type: f.type, allDay: q('#e-allday').checked,
        date: q('#e-date').value, endDate: '', start: q('#e-start').value || '09:00', end: q('#e-end').value || '',
        repeat: q('#e-repeat').value, until: '', loc: q('#e-loc').value.trim(), note: q('#e-note').value.trim(),
      };
      if (!data.title) { toast('Vul in wat de afspraak is'); q('#e-title').focus(); return; }
      if (!data.date) { toast('Kies een datum'); return; }
      if (data.allDay) { const ed = q('#e-enddate').value; if (ed && ed > data.date) data.endDate = ed; data.start = ''; data.end = ''; }
      else if (data.end && toMin(data.end) < toMin(data.start)) data.end = fromMin(toMin(data.start) + 60);
      if (data.repeat !== 'none') { const u = q('#e-until').value; if (u && u >= data.date) data.until = u; }
      saveEvent(ctx, data);
    };
    if (ev) {
      q('#e-copy').onclick = () => openEvent({ copy: { ...ev, date: occ, repeat: 'none', until: '' } });
      const del = q('#e-del');
      del.onclick = () => {
        if (ev.repeat !== 'none') return askDelete(ev, occ);
        if (del.dataset.sure) { state.events = state.events.filter(x => x.id !== ev.id); done('Afspraak verwijderd'); }
        else { del.dataset.sure = 1; del.textContent = 'Zeker weten?'; }
      };
    }
  });
}
function done(msg) { save(); closeSheet(); render(); if (msg) toast(msg); }
function saveEvent(ctx, data) {
  const ev = ctx.ev;
  if (!ev) {
    state.events.push({ id: uid(), skip: [], ...data });
    if (tab === 'week' && (data.date < weekOf || data.date > addDays(weekOf, 6))) { weekOf = weekStart(data.date); }
    return done(ctx.copy ? 'Kopie gemaakt' : 'Afspraak toegevoegd');
  }
  const occ = ctx.occ || ev.date;
  // eenmalige afspraak, of de herhaling zelf is aangepast: gewoon alles bijwerken
  if (ev.repeat === 'none' || data.repeat !== ev.repeat) {
    if (ev.repeat !== 'none' && data.repeat !== 'none') {
      // reeks met nieuwe herhaling: begin houden, behalve als de datum verschoven is
      const shift = diffDays(occ, data.date);
      data.date = addDays(ev.date, shift);
      if (data.endDate) data.endDate = addDays(data.date, diffDays(addDays(occ, shift), data.endDate));
    }
    Object.assign(ev, data);
    if (ev.repeat === 'none') ev.skip = [];
    return done('Bewaard');
  }
  openSheet(`<h2>Dit is een herhalende afspraak</h2>
    <p class="hint" style="margin:0 2px 14px">Wil je alleen deze keer aanpassen, of de hele reeks?</p>
    <div class="choice">
      <button class="btn primary" id="c-one">Alleen deze keer<small>${fmtLong(occ)}</small></button>
      <button class="btn ghost" id="c-all">Alle keren<small>${REPEATS[ev.repeat]}</small></button>
      <button class="btn ghost" id="c-back" style="background:none;border:none;color:var(--muted)">Annuleren</button>
    </div>`, root => {
    root.querySelector('#c-one').onclick = () => {
      ev.skip.push(occ);
      state.events.push({ id: uid(), skip: [], ...data, repeat: 'none', until: '' });
      done('Alleen deze keer aangepast');
    };
    root.querySelector('#c-all').onclick = () => {
      const shift = diffDays(occ, data.date);
      const len = data.endDate ? diffDays(data.date, data.endDate) : 0;
      const start = addDays(ev.date, shift);
      Object.assign(ev, { ...data, date: start, endDate: len ? addDays(start, len) : '', until: data.until || ev.until, skip: shift ? ev.skip.map(s => addDays(s, shift)) : ev.skip });
      done('Hele reeks aangepast');
    };
    root.querySelector('#c-back').onclick = () => openEvent(ctx);
  });
}
function askDelete(ev, occ) {
  openSheet(`<h2>Herhalende afspraak verwijderen</h2>
    <p class="hint" style="margin:0 2px 14px">${esc(ev.title)} · ${REPEATS[ev.repeat].toLowerCase()}</p>
    <div class="choice">
      <button class="btn ghost" id="x-one">Alleen deze keer<small>${fmtLong(occ)}</small></button>
      <button class="btn ghost" id="x-next">Deze en alle volgende keren</button>
      <button class="btn ghost" id="x-all" style="color:var(--warn)">De hele reeks</button>
      <button class="btn ghost" id="x-back" style="background:none;border:none;color:var(--muted)">Annuleren</button>
    </div>`, root => {
    root.querySelector('#x-one').onclick = () => { ev.skip.push(occ); done('Deze keer verwijderd'); };
    root.querySelector('#x-next').onclick = () => {
      const u = addDays(occ, -1);
      if (u < ev.date) state.events = state.events.filter(x => x.id !== ev.id); else ev.until = u;
      done('Verwijderd vanaf ' + fmtDate(occ));
    };
    root.querySelector('#x-all').onclick = () => { state.events = state.events.filter(x => x.id !== ev.id); done('Reeks verwijderd'); };
    root.querySelector('#x-back').onclick = () => openEvent({ ev, occ });
  });
}

/* ============ Lijst: komende afspraken + zoeken ============ */
function renderList() {
  const v = $('#v-list'), t = today();
  $('#title').textContent = 'Lijst';
  $('#hdr-actions').innerHTML = `<button class="iconbtn add" id="l-add" aria-label="Nieuwe afspraak">${ICON.plus}</button>`;
  $('#l-add').onclick = () => openEvent({ date: t });
  const q = query.trim().toLowerCase();
  const groups = [];
  let count = 0;
  if (q) {
    // zoek een jaar terug en twee jaar vooruit
    for (let i = -365; i <= 730 && count < 150; i++) {
      const d = addDays(t, i);
      const hits = eventsOn(d).filter(o => (o.occ === d || (d === t && o.occ < t)) &&
        `${o.ev.title} ${o.ev.loc || ''} ${o.ev.note || ''}`.toLowerCase().includes(q));
      if (hits.length) { groups.push([d, hits]); count += hits.length; }
    }
  } else {
    for (let i = 0; i < 90; i++) {
      const d = addDays(t, i);
      // meerdaagse afspraken alleen op de eerste dag (of vandaag als ze al bezig zijn)
      const list = eventsOn(d).filter(o => o.occ === d || i === 0);
      if (list.length) groups.push([d, list]);
    }
  }
  const head = d => {
    const n = diffDays(t, d);
    const rel = n === 0 ? 'Vandaag' : n === 1 ? 'Morgen' : n === -1 ? 'Gisteren' : cap(DAYNAMES[wd(d) - 1]);
    const yr = parseISO(d).getFullYear() !== parseISO(t).getFullYear() ? ' ' + parseISO(d).getFullYear() : '';
    return `<div class="section-h big"><span>${rel}<span class="dd">${n === 0 || n === 1 || n === -1 ? cap(DAYNAMES[wd(d) - 1]) + ' ' : ''}${fmtDate(d)}${yr}</span></span></div>`;
  };
  v.innerHTML = `
    <div class="search">${ICON.search}<input id="l-q" type="search" placeholder="Zoek in je afspraken" value="${esc(query)}" autocomplete="off"></div>
    <div style="margin-top:10px">${chipsHTML()}</div>
    <div id="l-res">${groups.length ? groups.map(([d, list]) => head(d) + `<div class="list">${list.map(o => itemHTML(o, { past: d < t })).join('')}</div>`).join('')
      : `<div class="emptystate">${q ? 'Niets gevonden' : 'Geen afspraken in de komende drie maanden'}</div>`}</div>
    <div class="addrow"><button class="addbtn2" id="l-add2">+ Afspraak</button></div>`;
  bindChips(v);
  const inp = $('#l-q');
  inp.oninput = () => { query = inp.value; clearTimeout(renderList._t); renderList._t = setTimeout(() => { const pos = inp.selectionStart; renderList(); const n = $('#l-q'); n.focus(); try { n.setSelectionRange(pos, pos); } catch {} }, 200); };
  $('#l-add2').onclick = () => openEvent({ date: t });
  v.querySelectorAll('[data-ev]').forEach(it => it.onclick = () => { const ev = state.events.find(x => x.id === it.dataset.ev); if (ev) openEvent({ ev, occ: it.dataset.occ }); });
}

/* ============ Instellingen ============ */
function renderSettings() {
  const v = $('#v-settings');
  $('#title').textContent = 'Instellingen';
  $('#hdr-actions').innerHTML = '';
  const bl = backupLabel();
  const counts = Object.fromEntries(state.types.map(t => [t.id, state.events.filter(e => e.type === t.id).length]));
  v.innerHTML = `
    <div class="card">
      <h3>Soorten afspraken</h3>
      <p>Elke soort heeft een eigen kleur in de agenda. Tik om de naam of kleur te wijzigen.</p>
      <div class="picklist">${state.types.map(t => `<div class="pick" data-type="${esc(t.id)}" style="${cvars(t.color)}"><i class="dot"></i><span class="nm">${esc(t.name)}</span><small>${counts[t.id] || 0}</small></div>`).join('')}</div>
      <button class="addbtn2" style="width:100%" id="s-addtype">+ Nieuwe soort</button>
    </div>
    <div class="card">
      <h3>Backup</h3>
      <div class="backupstatus ${bl.warn ? 'warn' : 'ok'}">${esc(bl.text)}</div>
      <p>Je afspraken staan alleen op deze telefoon. Bewaar af en toe een backup in iCloud Drive of je mail.</p>
      <div class="actions" style="margin-top:0">
        <button class="btn primary" id="s-export">Backup maken</button>
        <button class="btn ghost" id="s-import">Terugzetten</button>
      </div>
      <input type="file" id="s-file" accept="application/json,.json" hidden>
    </div>
    <div class="card">
      <h3>Opruimen</h3>
      <p>Verwijder eenmalige afspraken die langer dan een jaar geleden zijn.</p>
      <div class="actions" style="margin-top:0"><button class="btn ghost" id="s-clean">Oude afspraken opruimen</button></div>
      <div class="actions"><button class="btn ghost" id="s-reset" style="color:var(--warn)">Alles wissen</button></div>
    </div>
    <div class="card"><h3>Over deze app</h3><p class="num" style="margin:0">Agenda <b style="color:var(--ink)">versie ${APP_VERSION}</b> · ${fmtDateY(APP_DATE)}<br>${window.Capacitor ? 'iPhone-app' : 'Web-app'}</p></div>`;
  v.querySelectorAll('[data-type]').forEach(p => p.onclick = () => openType(p.dataset.type));
  $('#s-addtype').onclick = () => openType(null);
  $('#s-export').onclick = exportData;
  $('#s-import').onclick = () => $('#s-file').click();
  $('#s-file').onchange = e => importData(e.target.files[0]);
  $('#s-clean').onclick = () => {
    const limit = addDays(today(), -365), before = state.events.length;
    state.events = state.events.filter(e => e.repeat !== 'none' || (e.endDate || e.date) >= limit);
    save(); render(); toast(before - state.events.length ? `${before - state.events.length} opgeruimd` : 'Niets om op te ruimen');
  };
  const rs = $('#s-reset');
  rs.onclick = () => { if (rs.dataset.sure) { state = seed(); save(); render(); toast('Gewist'); } else { rs.dataset.sure = 1; rs.textContent = 'Tik nogmaals om alles te wissen'; } };
}
// overzicht van alle soorten (via 'Soorten beheren' bij de filter)
function openTypes() {
  const counts = id => state.events.filter(e => e.type === id).length;
  openSheet(`<h2>Soorten afspraken</h2>
    <p class="hint" style="margin:-6px 2px 12px">Tik op een soort om de naam of kleur te wijzigen. Met de pijltjes zet je ze in een andere volgorde.</p>
    <div class="picklist" id="ts-list">${state.types.map((t, i) => `<div class="pick" data-type="${esc(t.id)}" style="${cvars(t.color)}">
      <i class="dot"></i><span class="nm">${esc(t.name)}</span><small>${counts(t.id)}</small>
      <button class="mv" data-mv="-1" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Omhoog">↑</button>
      <button class="mv" data-mv="1" data-i="${i}" ${i === state.types.length - 1 ? 'disabled' : ''} aria-label="Omlaag">↓</button></div>`).join('')}</div>
    <div class="actions"><button class="btn ghost" id="ts-close">Klaar</button><button class="btn primary" id="ts-add">+ Nieuwe soort</button></div>`, root => {
    root.querySelector('#ts-close').onclick = closeSheet;
    root.querySelector('#ts-add').onclick = () => openType(null, true);
    root.querySelector('#ts-list').onclick = e => {
      const mv = e.target.closest('[data-mv]');
      if (mv) { const i = +mv.dataset.i, j = i + +mv.dataset.mv; [state.types[i], state.types[j]] = [state.types[j], state.types[i]]; save(); render(); openTypes(); return; }
      const p = e.target.closest('[data-type]'); if (p) openType(p.dataset.type, true);
    };
  });
}
function openType(id, back) {
  const t = id ? state.types.find(x => x.id === id) : null;
  const used = new Set(state.types.map(x => x.color));
  let color = t ? t.color : (Object.keys(COLORS).find(k => !used.has(k)) || 'bordeaux');
  const n = t ? state.events.filter(e => e.type === t.id).length : 0;
  const isCustom = () => !COLORS[color];
  const custom = () => isCustom() ? colorPair(color)[0] : '#8FB8A8';
  const sw = () => Object.keys(COLORS).map(k => `<button type="button" class="sw ${k === color ? 'on' : ''}" data-c="${k}" style="${cvars(k)}" aria-label="${COLORS[k].name}" title="${COLORS[k].name}">${ICON.check}</button>`).join('') +
    `<label class="sw custom ${isCustom() ? 'on' : ''}" style="${isCustom() ? cvars(color) : ''}" title="Eigen kleur">${isCustom() ? ICON.check : '<span>Eigen</span>'}<input type="color" id="t-custom" value="${custom()}"></label>`;
  const after = () => { if (back) { render(); openTypes(); } else done(); };
  openSheet(`<h2>${t ? 'Soort wijzigen' : 'Nieuwe soort'}</h2>
    <div class="field"><label>Naam</label><input id="t-name" value="${esc(t ? t.name : '')}" placeholder="Bijv. Sport" autocomplete="off"></div>
    <div class="field"><label>Kleur <span id="t-cname" style="color:var(--ink);font-weight:600"></span></label><div class="swatches" id="t-sw">${sw()}</div></div>
    <div class="preview" id="t-prev"></div>
    <div class="actions">
      ${t && state.types.length > 1 ? '<button class="btn danger" id="t-del">Verwijderen</button>' : ''}
      <button class="btn ghost" id="t-cancel">${back ? 'Terug' : 'Annuleren'}</button>
      <button class="btn primary" id="t-save">Bewaren</button>
    </div>`, root => {
    const q = s => root.querySelector(s);
    const prev = () => {
      q('#t-cname').textContent = isCustom() ? '· eigen kleur' : '· ' + COLORS[color].name;
      q('#t-prev').innerHTML = `<div class="ev" style="${cvars(color)};font-size:14px;padding:6px 10px"><span class="tm">10:00</span><span class="tt">${esc(q('#t-name').value || 'Voorbeeld')}</span></div><span class="pill t" style="${cvars(color)}">${esc(q('#t-name').value || 'Voorbeeld')}</span>`;
    };
    const bindCustom = () => { const c = q('#t-custom'); c.oninput = c.onchange = () => { color = c.value.toUpperCase(); q('#t-sw').innerHTML = sw(); bindCustom(); prev(); }; };
    prev(); bindCustom();
    q('#t-name').oninput = prev;
    q('#t-sw').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; color = b.dataset.c; q('#t-sw').innerHTML = sw(); bindCustom(); prev(); };
    q('#t-cancel').onclick = () => back ? openTypes() : closeSheet();
    if (!t) setTimeout(() => q('#t-name').focus(), 280);
    q('#t-save').onclick = () => {
      const name = q('#t-name').value.trim();
      if (!name) { toast('Geef de soort een naam'); return; }
      if (t) Object.assign(t, { name, color }); else state.types.push({ id: uid(), name, color });
      save(); toast('Bewaard'); after();
    };
    const del = q('#t-del');
    if (del) del.onclick = () => {
      const rest = state.types.filter(x => x.id !== t.id);
      if (n && !del.dataset.sure) { del.dataset.sure = 1; del.textContent = `${n} afspraken worden ${rest[0].name}`; return; }
      if (!n && !del.dataset.sure) { del.dataset.sure = 1; del.textContent = 'Zeker weten?'; return; }
      state.events.forEach(e => { if (e.type === t.id) e.type = rest[0].id; });
      state.types = rest; if (filter === t.id) filter = 'all';
      save(); toast('Soort verwijderd'); after();
    };
  });
}

/* ============ Backup ============ */
const LB_KEY = 'agenda-last-backup';
const lastBackup = () => { try { return localStorage.getItem(LB_KEY); } catch { return null; } };
function markBackup() { try { localStorage.setItem(LB_KEY, new Date().toISOString()); } catch {} toast('Backup gemaakt'); if (tab === 'settings') render(); }
function backupLabel() {
  const lb = lastBackup();
  if (!lb) return { text: 'Nog geen backup gemaakt', warn: true };
  const d = new Date(lb), days = Math.floor((Date.now() - d) / 864e5);
  const when = d.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' om ' + d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
  return { text: `Laatste backup: ${when}`, warn: days >= 30, days };
}
async function exportData() {
  const name = `agenda-backup-${today()}.json`;
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  try {
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Agenda backup' }); markBackup(); return; }
  } catch (e) { if (e.name === 'AbortError') { toast('Backup geannuleerd'); return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  markBackup();
}
function importData(file) {
  if (!file) return;
  const fr = new FileReader();
  fr.onload = () => {
    try {
      const d = JSON.parse(fr.result); if (!Array.isArray(d.events)) throw 0;
      state = { version: 1, events: d.events, types: d.types, settings: d.settings || {} }; normalize(); save(); render(); toast('Backup teruggezet');
    } catch { toast('Dit is geen geldig backupbestand'); }
  };
  fr.readAsText(file);
}

/* ============ Render ============ */
function badges() {
  const n = eventsOn(today(), false).length, b = $('#b-list');
  b.hidden = !n; b.textContent = n;
}
function render() {
  document.querySelectorAll('nav.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'v-' + tab));
  document.body.classList.toggle('weekmode', tab === 'week');
  ({ week: renderWeek, list: renderList, settings: renderSettings })[tab]();
  badges();
}
render();
if (darkMQ.addEventListener) darkMQ.addEventListener('change', render);
try {
  const seen = localStorage.getItem('agenda-seen-version');
  if (seen && seen !== APP_VERSION) setTimeout(() => toast(`Bijgewerkt naar versie ${APP_VERSION}`), 400);
  localStorage.setItem('agenda-seen-version', APP_VERSION);
} catch {}
// Kom je de volgende dag terug in de app, dan klopt 'vandaag' weer
let lastToday = today();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  const t = today();
  if (t !== lastToday) { if (weekOf === weekStart(lastToday)) weekOf = weekStart(t); lastToday = t; }
  render();
});

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
