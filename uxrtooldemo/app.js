'use strict';
/* ---------- config ---------- */
const AUTH_USER = 'marcuxrtool', AUTH_PASS = 'demo';
const LOGO = '/images/ml-logo.webp';

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const fmtDur = ms => { ms = Math.max(0, Math.round((ms || 0) / 1000)); return Math.floor(ms / 60) + ':' + String(ms % 60).padStart(2, '0'); };
const fmtDate = t => t ? new Date(t).toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Never';
const ago = t => { if (!t) return 'never'; const d = Math.floor((Date.now() - t) / 864e5); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d + 'd ago'; };
const slugify = s => (s || 'test').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'test';
const logoHTML = (cls = '') => `<img class="logo-img ${cls}" src="${LOGO}" alt="Marc Laurente" onerror="this.replaceWith(Object.assign(document.createElement('b'),{textContent:'Marc Laurente'}))">`;
const toast = m => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.append(t); setTimeout(() => t.remove(), 2200); };
const testLink = t => location.origin + location.pathname + '#/t/' + t.slug;

/* ---------- storage (IndexedDB) ---------- */
const DB = (() => {
  let db;
  const open = () => db ? Promise.resolve(db) : new Promise((res, rej) => {
    const r = indexedDB.open('uxr-demo', 1);
    r.onupgradeneeded = () => ['tests', 'participants', 'sessions', 'folders', 'recordings'].forEach(s => r.result.createObjectStore(s, { keyPath: 'id' }));
    r.onsuccess = () => { db = r.result; res(db); }; r.onerror = () => rej(r.error);
  });
  const tx = async (s, m, f) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction(s, m); const rq = f(t.objectStore(s)); t.oncomplete = () => res(rq && rq.result); t.onerror = () => rej(t.error); }); };
  return { all: s => tx(s, 'readonly', o => o.getAll()), get: (s, id) => tx(s, 'readonly', o => o.get(id)), put: (s, v) => tx(s, 'readwrite', o => o.put(v)), del: (s, id) => tx(s, 'readwrite', o => o.delete(id)) };
})();
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }

/* ---------- ui primitives ---------- */
const app = $('#app');
function modal(html, wide) {
  const b = document.createElement('div'); b.className = 'backdrop';
  b.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog">${html}</div>`;
  const close = () => { b.remove(); document.removeEventListener('keydown', esc); b.onclose && b.onclose(); };
  const esc = e => e.key === 'Escape' && close();
  b.addEventListener('mousedown', e => { if (e.target === b) close(); });
  document.addEventListener('keydown', esc); document.body.append(b);
  b.close = close; $$('[data-close]', b).forEach(x => x.onclick = close);
  return b;
}
const confirmBox = (msg, ok = 'Delete') => new Promise(res => {
  const m = modal(`<h2>${h(msg)}</h2><div class="foot"><button class="btn" data-close>Cancel</button><button class="btn danger" id="y">${ok}</button></div>`);
  m.onclose = () => res(false); $('#y', m).onclick = () => { m.onclose = null; m.close(); res(true); };
});
const icons = {
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>', plus: '<path d="M12 5v14M5 12h14"/>', tests: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8"/>',
  folder: '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6M17 4a3.5 3.5 0 010 7M22 20c0-3-2-5-5-5.5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 115 .5c0 1.5-2.5 2-2.5 3.5M12 17h.01"/>', out: '<path d="M15 4h4a1 1 0 011 1v14a1 1 0 01-1 1h-4M10 16l-4-4 4-4M6 12h10"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>'
};
const ico = n => `<svg viewBox="0 0 24 24">${icons[n]}</svg>`;
const statArt = {
  tests: `<svg class="stat-art" viewBox="0 0 120 80" aria-hidden="true"><g transform="rotate(8 78 40)"><rect x="52" y="8" width="52" height="64" rx="7" style="fill:var(--panel2);stroke:var(--border)" opacity=".7"/></g><rect x="26" y="6" width="58" height="68" rx="7" style="fill:var(--panel2);stroke:var(--border)"/><rect x="35" y="15" width="26" height="5" rx="2.5" style="fill:var(--accent)"/><circle cx="40" cy="31" r="5" style="fill:var(--accent)"/><path d="M37.6 31.3l1.9 1.9 3.3-3.6" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><rect x="50" y="29" width="26" height="4" rx="2" style="fill:var(--border)"/><circle cx="40" cy="45" r="5" style="fill:var(--accent)"/><path d="M37.6 45.3l1.9 1.9 3.3-3.6" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><rect x="50" y="43" width="20" height="4" rx="2" style="fill:var(--border)"/><circle cx="40" cy="59" r="4.5" fill="none" style="stroke:var(--border)" stroke-width="1.5"/><rect x="50" y="57" width="24" height="4" rx="2" style="fill:var(--border)"/></svg>`,
  sessions: `<svg class="stat-art" viewBox="0 0 120 80" aria-hidden="true"><rect x="8" y="8" width="84" height="58" rx="8" style="fill:var(--panel2);stroke:var(--border)"/><circle cx="17" cy="17" r="2.2" style="fill:var(--muted)" opacity=".45"/><circle cx="24" cy="17" r="2.2" style="fill:var(--muted)" opacity=".45"/><circle cx="31" cy="17" r="2.2" style="fill:var(--muted)" opacity=".45"/><rect x="58" y="12" width="28" height="11" rx="5.5" fill="#d9534f" fill-opacity=".14" stroke="#d9534f" stroke-opacity=".4"/><circle cx="65" cy="17.5" r="2.6" fill="#d9534f"/><rect x="70" y="16" width="11" height="3" rx="1.5" fill="#d9534f" opacity=".6"/><rect x="14" y="27" width="72" height="24" rx="4" style="fill:var(--accent);fill-opacity:.12;stroke:var(--accent);stroke-opacity:.35"/><circle cx="50" cy="39" r="8" style="fill:var(--accent)"/><path d="M47.6 35l8 4-8 4z" fill="#fff"/><rect x="14" y="56" width="72" height="3" rx="1.5" style="fill:var(--border)"/><rect x="14" y="56" width="44" height="3" rx="1.5" style="fill:var(--accent)"/><circle cx="58" cy="57.5" r="3.5" style="fill:var(--accent)"/><circle cx="98" cy="58" r="14" style="fill:var(--panel);stroke:var(--border)"/><circle cx="98" cy="58" r="8" style="fill:var(--bg);stroke:var(--border)"/><circle cx="98" cy="58" r="3" style="fill:var(--muted)" opacity=".6"/></svg>`,
  folders: `<svg class="stat-art" viewBox="0 0 120 80" aria-hidden="true"><g transform="rotate(-6 40 44)"><path d="M14 22a5 5 0 015-5h16l6 7h40a5 5 0 015 5v32a5 5 0 01-5 5H19a5 5 0 01-5-5z" style="fill:var(--panel2);stroke:var(--border)" opacity=".7"/></g><rect x="34" y="12" width="46" height="36" rx="4" style="fill:var(--panel);stroke:var(--border)"/><rect x="41" y="20" width="18" height="4" rx="2" style="fill:var(--accent)"/><rect x="41" y="29" width="32" height="3" rx="1.5" style="fill:var(--border)"/><rect x="41" y="36" width="24" height="3" rx="1.5" style="fill:var(--border)"/><path d="M10 38a5 5 0 015-5h18l6 6h46a5 5 0 015 5v24a5 5 0 01-5 5H15a5 5 0 01-5-5z" style="fill:var(--accent);fill-opacity:.16;stroke:var(--accent);stroke-opacity:.45"/><rect x="18" y="55" width="26" height="4" rx="2" style="fill:var(--accent)" opacity=".8"/><rect x="18" y="63" width="40" height="3" rx="1.5" style="fill:var(--accent)" opacity=".35"/></svg>`
};
const themeIcon = isMoon => {
  let rays = ''; for (let a = 0; a < 360; a += 45) rays += `<line x1="12" y1="2" x2="12" y2="4.2" transform="rotate(${a} 12 12)"/>`;
  return `<svg class="theme-icon${isMoon ? ' is-moon' : ''}" viewBox="0 0 24 24" aria-hidden="true"><mask id="tmk"><rect width="24" height="24" fill="#fff"/><circle class="tm-cut" cx="18" cy="7" r="7" fill="#000"/></mask><circle class="tm-core" cx="12" cy="12" r="8" fill="currentColor" mask="url(#tmk)"/><g class="tm-rays" stroke="currentColor" stroke-width="2" stroke-linecap="round">${rays}</g></svg>`;
};

/* ---------- auth ---------- */
const authed = () => sessionStorage.getItem('uxr_auth') === '1';
function loginView() {
  const eyeOn = '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', eyeOff = '<path d="M3 3l18 18M10.6 6.2A10 10 0 0112 6c6.4 0 10 6 10 6a17 17 0 01-3.2 3.9M6.6 6.7C3.9 8.5 2 12 2 12s3.6 6 10 6c1.5 0 2.8-.3 4-.8M9.9 9.9a3 3 0 004.2 4.2"/>';
  app.innerHTML = `<div class="center login-bg"><form class="login signin" id="lf" autocomplete="off">
    ${logoHTML()}<div class="tagline">Unmoderated Testing Tool</div>
    <p class="sub">Sign in to continue.</p>
    <div class="card"><div class="err" id="er" role="alert"></div>
      <label class="field"><span>Username</span><div class="inp"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/></svg><input type="text" id="u" autocomplete="username" autofocus></div></label>
      <label class="field"><span>Password</span><div class="inp"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 018 0v3"/></svg><input type="password" id="p" autocomplete="current-password"><button type="button" class="eye" id="eye" aria-label="Show password"><svg viewBox="0 0 24 24" aria-hidden="true">${eyeOn}</svg></button></div></label>
      <button class="btn primary block" type="submit">Sign in</button></div></form></div>`;
  $('#eye').onclick = () => { const i = $('#p'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; $('#eye').setAttribute('aria-label', show ? 'Hide password' : 'Show password'); $('#eye svg').innerHTML = show ? eyeOff : eyeOn; i.focus(); };
  $('#lf').onsubmit = e => {
    e.preventDefault();
    if ($('#u').value.trim() === AUTH_USER && $('#p').value === AUTH_PASS) { sessionStorage.setItem('uxr_auth', '1'); location.hash = '#/'; route(); }
    else $('#er').textContent = 'Incorrect username or password.';
  };
}

/* ---------- shell ---------- */
function shell(active, inner) {
  const nav = [['#/', 'Dashboard', 'home', 'home'], ['#/tests/new', 'Create Test', 'plus', 'new'], ['#/tests', 'Tests', 'tests', 'tests'], ['#/folders', 'Folders', 'folder', 'folders'], ['#/participants', 'Participants', 'users', 'participants']];
  app.innerHTML = `<div class="shell"><aside class="side"><div class="brand">${logoHTML()}<div class="tagline">Unmoderated Testing Tool</div></div>
    <nav class="nav" style="display:flex;flex-direction:column;flex:1">${nav.map(n => `<a href="${n[0]}" class="${active === n[3] ? 'on' : ''}">${ico(n[2])}${n[1]}</a>`).join('')}
    <div class="bottom"><button id="help">${ico('help')}Help</button><button id="out">${ico('out')}Sign out</button></div></nav></aside>
    <div class="main"><div class="top"><div class="mbrand">${logoHTML()}<div class="tagline">Unmoderated Testing Tool</div></div><div class="search"><input type="search" id="q" placeholder="Search tests, folders, participants…" autocomplete="off"><div class="results" id="qr" hidden></div></div>
    <button class="iconbtn sbtn" id="sbtn" type="button" aria-label="Search">${ico('search')}</button>
    <button class="iconbtn" id="theme" title="Toggle light / dark" aria-label="${document.documentElement.dataset.theme !== 'light' ? 'Switch to light mode' : 'Switch to dark mode'}">${themeIcon(document.documentElement.dataset.theme !== 'light')}</button>
    <button class="burger" id="burger" type="button" aria-label="Menu" aria-expanded="false" aria-controls="mmenu"><span></span><span></span><span></span></button></div>
    <div class="mmenu" id="mmenu">${nav.map(n => `<a href="${n[0]}" class="${active === n[3] ? 'on' : ''}">${ico(n[2])}${n[1]}</a>`).join('')}
      <div class="msep"></div><button id="mhelp" type="button">${ico('help')}Help</button><button id="mout" type="button">${ico('out')}Sign out</button></div>
    <div id="view">${inner}</div></div></div>`;
  document.body.style.overflow = '';
  $('#out').onclick = () => { sessionStorage.removeItem('uxr_auth'); route(); };
  $('#theme').onclick = () => { const d = document.documentElement; d.dataset.theme = d.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('uxr_theme', d.dataset.theme); } catch (e) { } const dark = d.dataset.theme !== 'light'; $('#theme .theme-icon').classList.toggle('is-moon', dark); $('#theme').setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode'); };
  const burger = $('#burger'), mm = $('#mmenu');
  const setMenu = o => { burger.classList.toggle('is-open', o); $('.top').classList.toggle('menu-open', o); if (o) $('.top').classList.remove('searching'); burger.setAttribute('aria-expanded', o); mm.classList.toggle('open', o); document.body.style.overflow = o ? 'hidden' : ''; if (o) mm.style.top = $('.top').getBoundingClientRect().bottom + 'px'; };
  burger.onclick = () => setMenu(!mm.classList.contains('open'));
  $$('a', mm).forEach(a => a.onclick = () => setMenu(false));
  $('#mhelp').onclick = () => { setMenu(false); helpModal(); };
  $('#mout').onclick = () => { setMenu(false); sessionStorage.removeItem('uxr_auth'); route(); };
  if (window._mkey) removeEventListener('keydown', window._mkey); if (window._mwide) removeEventListener('resize', window._mwide);
  window._mkey = e => { if (e.key === 'Escape' && mm.classList.contains('open')) setMenu(false); };
  window._mwide = () => { if (innerWidth > 820 && mm.classList.contains('open')) setMenu(false); else if (mm.classList.contains('open')) mm.style.top = $('.top').getBoundingClientRect().bottom + 'px'; };
  addEventListener('keydown', window._mkey); addEventListener('resize', window._mwide);
  $('#help').onclick = helpModal;
  const q = $('#q'), qr = $('#qr');
  q.oninput = async () => {
    const s = q.value.trim().toLowerCase(); if (!s) return qr.hidden = true;
    const [T, P, F] = await Promise.all([DB.all('tests'), DB.all('participants'), DB.all('folders')]);
    const r = [...T.filter(t => t.name.toLowerCase().includes(s)).map(t => [`#/tests/${t.id}`, t.name, 'Test']), ...F.filter(f => f.name.toLowerCase().includes(s)).map(f => ['#/folders', f.name, 'Folder']), ...P.filter(p => (p.name + p.email + p.company).toLowerCase().includes(s)).map(p => ['#/participants', p.name, 'Participant'])];
    qr.hidden = false; qr.innerHTML = r.length ? r.map(x => `<a href="${x[0]}">${h(x[1])}<small>${x[2]}</small></a>`).join('') : '<a style="color:var(--muted)">No matches</a>';
  };
  const topBar = $('.top');
  $('#sbtn').onclick = () => { topBar.classList.add('searching'); q.focus(); };
  q.onkeydown = e => { if (e.key === 'Escape') q.blur(); };
  q.onblur = () => setTimeout(() => { qr.hidden = true; topBar.classList.remove('searching'); }, 200);
}
function helpModal() {
  modal(`<h2>How it works</h2><ol style="padding-left:18px;line-height:1.8"><li><b>Add participants</b> (optional) manually or import a CSV.</li><li><b>Create a test</b>: scenario, tasks (prototype link or plain instructions) and post-task questions.</li><li><b>Share the link</b> shown on the test page. Participants enter their email and the test password.</li><li>They grant camera, mic and screen access, then work through each task while everything is recorded.</li><li><b>Review results</b>: completion, time per task, answers and the recordings.</li></ol>
  <p class="muted small">Everything is stored in this browser on this computer. Open participant links in this same browser to try a session yourself.</p><div class="foot"><button class="btn primary" data-close>Got it</button></div>`);
}

/* ---------- dashboard ---------- */
async function dashboard() {
  const [T, S, F] = await Promise.all([DB.all('tests'), DB.all('sessions'), DB.all('folders')]);
  const hr = new Date().getHours(), g = hr >= 5 && hr < 12 ? 'Good morning' : hr >= 12 && hr < 17 ? 'Good afternoon' : 'Good evening';
  shell('home', `<div class="page"><div class="card hero"><div><div class="eyebrow">Research</div><h1>${g}!</h1>
    <p>Run unmoderated user tests against a prototype URL. Create a test, share the link, take it for a spin — webcam, mic, and screen are recorded — and come back here to review the session.</p>
    <p class="small">Need a refresher? Tap <b>Help</b> in the side nav for the full walkthrough.</p>
    <div class="row"><a class="btn primary" href="#/tests/new">Create a test</a><a class="btn" href="#/tests">View all tests</a></div></div>
    <div class="mock"><svg class="mockart" viewBox="0 0 450 316" aria-hidden="true" focusable="false">
<defs><radialGradient id="mkGlow"><stop offset="0" style="stop-color:var(--accent);stop-opacity:.16"/><stop offset="1" style="stop-color:var(--accent);stop-opacity:0"/></radialGradient>
<filter id="mkShadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#000" flood-opacity=".35"/></filter></defs>
<circle cx="222" cy="160" r="146" fill="url(#mkGlow)" style="stroke:var(--accent);stroke-opacity:.18" stroke-width="1"/>
<g transform="rotate(-8 114 188)"><rect x="60" y="132" width="108" height="112" rx="10" style="fill:var(--panel2);stroke:var(--border)" opacity=".75"/><circle cx="91" cy="170" r="10" style="fill:var(--accent)" opacity=".85"/><rect x="82" y="197" width="68" height="5" rx="2.5" style="fill:var(--border)"/><rect x="82" y="209" width="48" height="5" rx="2.5" style="fill:var(--border)"/></g>
<g transform="rotate(7 352 106)"><rect x="285" y="62" width="135" height="88" rx="10" style="fill:var(--panel2);stroke:var(--border)" opacity=".75"/><rect x="336" y="86" width="62" height="5" rx="2.5" style="fill:var(--border)"/><rect x="336" y="99" width="46" height="5" rx="2.5" style="fill:var(--border)"/><circle cx="324" cy="132" r="8" style="fill:var(--accent)" opacity=".85"/></g>
<g filter="url(#mkShadow)"><rect x="113" y="65" width="222" height="180" rx="10" style="fill:var(--panel2);stroke:var(--border)"/></g>
<circle cx="128" cy="79" r="3.5" style="fill:var(--muted)" opacity=".45"/><circle cx="139" cy="79" r="3.5" style="fill:var(--muted)" opacity=".45"/><circle cx="150" cy="79" r="3.5" style="fill:var(--muted)" opacity=".45"/><circle cx="319" cy="79" r="4" fill="#d9534f"/>
<path d="M113.5 93.5H334.5" style="stroke:var(--border)"/>
<rect x="127" y="107" width="192" height="41" rx="6" style="fill:var(--accent);fill-opacity:.13;stroke:var(--accent);stroke-opacity:.4"/><rect x="139" y="119" width="70" height="7" rx="3.5" style="fill:var(--accent)"/><rect x="139" y="133" width="109" height="4" rx="2" style="fill:var(--accent)" opacity=".45"/>
<rect x="128" y="159" width="191" height="6" rx="3" style="fill:var(--border)"/><rect x="128" y="172" width="155" height="6" rx="3" style="fill:var(--border)"/><rect x="128" y="185" width="172" height="6" rx="3" style="fill:var(--border)"/>
<rect x="128" y="207" width="109" height="26" rx="5" style="fill:var(--accent)"/><rect x="143" y="217" width="54" height="5" rx="2.5" fill="#fff" opacity=".92"/>
<circle cx="310" cy="220" r="13" style="fill:var(--panel);stroke:var(--border)"/><circle cx="310" cy="220" r="7" style="fill:var(--bg);stroke:var(--border)"/><circle cx="310" cy="220" r="2.5" style="fill:var(--muted)" opacity=".6"/>
<path d="M234 205v21l5.2-5 4.2 9.2 3.6-1.7-4.2-9h7z" fill="#fff" stroke="#1a1c1f" stroke-width="1.2" stroke-linejoin="round"/>
</svg></div></div>
    <div class="stats"><a class="stat" href="#/tests"><small>Tests <span>→</span></small><b>${T.length}</b>${statArt.tests}</a><a class="stat" href="#/tests"><small>Sessions recorded <span>→</span></small><b>${S.length}</b>${statArt.sessions}</a><a class="stat" href="#/folders"><small>Folders <span>→</span></small><b>${F.length}</b>${statArt.folders}</a></div></div>`);
}

/* ---------- participants ---------- */
const csvParse = txt => {
  const rows = []; let r = [], c = '', q = false;
  for (let i = 0; i < txt.length; i++) { const ch = txt[i];
    if (q) { if (ch === '"') { if (txt[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { r.push(c); c = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && txt[i + 1] === '\n') i++; r.push(c); c = ''; rows.push(r); r = []; } else c += ch; }
  if (c || r.length) { r.push(c); rows.push(r); } return rows.filter(r => r.some(x => x.trim()));
};
async function participants() {
  let [P, S] = await Promise.all([DB.all('participants'), DB.all('sessions')]);
  let view = localStorage.getItem('uxr_pview') || 'card', sort = 'name', filter = '';
  const stats = p => { const s = S.filter(x => x.email && x.email.toLowerCase() === (p.email || '').toLowerCase()); return { n: s.length, last: Math.max(0, ...s.map(x => x.startedAt)) }; };
  shell('participants', `<div class="page"><div class="pagehead"><div><h1>Participants</h1><div class="muted small" id="cnt"></div></div><div class="actions">
    <label class="muted small">Sort <select id="sort" style="width:auto;display:inline-block"><option value="name">Name</option><option value="company">Company</option><option value="recent">Last session</option></select></label>
    <span><button class="btn sm" data-v="card">Card</button> <button class="btn sm" data-v="table">Table</button></span>
    <button class="btn" id="imp">Import</button><button class="btn primary" id="newp">+ New participant</button></div></div>
    <div class="toolbar"><input class="grow" type="search" id="pf" placeholder="Search by name, email, role, or tag…"><label class="small muted"><input type="checkbox" id="all"> Select all</label><button class="btn danger sm" id="del" hidden>Delete selected</button></div><div id="list"></div>
    <input type="file" id="file" accept=".csv,.xlsx,.xls" hidden></div>`);
  const sel = new Set();
  const draw = () => {
    let L = P.filter(p => (p.name + ' ' + p.email + ' ' + p.company + ' ' + p.notes).toLowerCase().includes(filter));
    L.sort((a, b) => sort === 'recent' ? stats(b).last - stats(a).last : (a[sort] || '').localeCompare(b[sort] || ''));
    $('#cnt').textContent = `${L.length} participant${L.length === 1 ? '' : 's'}`; $('#del').hidden = !sel.size;
    if (!L.length) { $('#list').innerHTML = `<div class="card empty">No participants yet. Add one, or import a CSV or Excel file.<br>(You can also just run a session — participants are added when they sign in.)</div>`; return; }
    const meta = p => [p.company, p.units && p.units + ' units', p.email].filter(Boolean).join(' · ');
    $('#list').innerHTML = view === 'card' ? `<div class="grid">${L.map(p => { const s = stats(p); return `<div class="pcard" data-id="${p.id}"><input type="checkbox" data-sel="${p.id}" ${sel.has(p.id) ? 'checked' : ''}><h3>${h(p.name)}</h3><div>${h(meta(p))}</div><div>${s.n} session${s.n === 1 ? '' : 's'} · Last session: ${s.n ? ago(s.last) : 'never'}</div><div>Last contacted: ${ago(p.lastContacted)}</div></div>`; }).join('')}</div>` :
      `<div class="card" style="padding:0"><table class="t"><tr><th></th><th>Name</th><th>Email</th><th>Company</th><th>Units</th><th class="r">Sessions</th><th>Last contacted</th></tr>${L.map(p => `<tr class="click" data-id="${p.id}"><td><input type="checkbox" data-sel="${p.id}" ${sel.has(p.id) ? 'checked' : ''}></td><td>${h(p.name)}</td><td>${h(p.email)}</td><td>${h(p.company)}</td><td>${h(p.units)}</td><td class="r">${stats(p).n}</td><td>${ago(p.lastContacted)}</td></tr>`).join('')}</table></div>`;
    $$('[data-sel]').forEach(c => { c.onclick = e => { e.stopPropagation(); c.checked ? sel.add(c.dataset.sel) : sel.delete(c.dataset.sel); $('#del').hidden = !sel.size; }; });
    $$('[data-id]', $('#list')).forEach(el => el.onclick = () => edit(P.find(p => p.id === el.dataset.id)));
  };
  const reload = async () => { P = await DB.all('participants'); draw(); };
  const edit = p => {
    p = p || { id: uid(), name: '', email: '', company: '', units: '', notes: '' };
    const m = modal(`<h2>${p.created ? 'Edit' : 'New'} participant</h2><form id="pf2"><div class="two"><label class="field"><span>Name</span><input type="text" id="n" value="${h(p.name)}" required></label><label class="field"><span>Email</span><input type="email" id="e" value="${h(p.email)}"></label>
      <label class="field"><span>Company</span><input type="text" id="c" value="${h(p.company)}"></label><label class="field"><span>Units managed</span><input type="text" id="u" value="${h(p.units)}"></label></div>
      <label class="field"><span>Notes / role / tags</span><textarea id="no">${h(p.notes)}</textarea></label>
      <div class="foot">${p.created ? '<button type="button" class="btn danger" id="rm" style="margin-right:auto">Delete</button><button type="button" class="btn" id="ct">Mark contacted today</button>' : ''}<button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Save</button></div></form>`);
    $('#pf2', m).onsubmit = async e => { e.preventDefault(); Object.assign(p, { name: $('#n', m).value.trim(), email: $('#e', m).value.trim(), company: $('#c', m).value.trim(), units: $('#u', m).value.trim(), notes: $('#no', m).value.trim(), created: p.created || Date.now() }); await DB.put('participants', p); m.close(); reload(); };
    if (p.created) { $('#rm', m).onclick = async () => { if (await confirmBox('Delete this participant?')) { await DB.del('participants', p.id); m.close(); reload(); } }; $('#ct', m).onclick = async () => { p.lastContacted = Date.now(); await DB.put('participants', p); m.close(); reload(); }; }
  };
  $('#newp').onclick = () => edit(); $('#pf').oninput = e => { filter = e.target.value.toLowerCase(); draw(); };
  $('#sort').onchange = e => { sort = e.target.value; draw(); };
  $$('[data-v]').forEach(b => b.onclick = () => { view = b.dataset.v; localStorage.setItem('uxr_pview', view); draw(); });
  $('#all').onchange = e => { sel.clear(); if (e.target.checked) P.forEach(p => sel.add(p.id)); draw(); };
  $('#del').onclick = async () => { if (await confirmBox(`Delete ${sel.size} participant(s)?`)) { for (const id of sel) await DB.del('participants', id); sel.clear(); reload(); } };
  $('#imp').onclick = () => $('#file').click();
  $('#file').onchange = async e => {
    const f = e.target.files[0]; if (!f) return; let rows;
    try {
      if (/\.csv$/i.test(f.name)) rows = csvParse(await f.text());
      else { if (!window.XLSX) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); const wb = XLSX.read(await f.arrayBuffer()); rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 }).filter(r => r.length); }
    } catch (err) { return toast('Could not read that file'); }
    const head = rows[0].map(x => String(x).toLowerCase()); const col = (...k) => head.findIndex(x => k.some(y => x.includes(y)));
    const ci = { name: col('name'), email: col('email'), company: col('company', 'organization'), units: col('unit', 'propert'), notes: col('note', 'role', 'tag') };
    let n = 0; for (const r of rows.slice(1)) { const g = i => i >= 0 ? String(r[i] ?? '').trim() : ''; if (!g(ci.name) && !g(ci.email)) continue; await DB.put('participants', { id: uid(), name: g(ci.name) || g(ci.email), email: g(ci.email), company: g(ci.company), units: g(ci.units), notes: g(ci.notes), created: Date.now() }); n++; }
    toast(`Imported ${n} participant${n === 1 ? '' : 's'}`); e.target.value = ''; reload();
  };
  draw();
}

/* ---------- folders ---------- */
async function folders() {
  const [F, T] = await Promise.all([DB.all('folders'), DB.all('tests')]);
  shell('folders', `<div class="page narrow"><div class="pagehead"><h1>Folders</h1><div class="actions"><button class="btn primary" id="nf">+ New folder</button></div></div>
    ${F.length ? F.map(f => { const ts = T.filter(t => t.folderId === f.id); return `<div class="card" style="margin-bottom:12px"><div class="srow" style="padding-top:0"><h3 class="grow">${h(f.name)}</h3><button class="btn sm" data-r="${f.id}">Rename</button><button class="btn sm danger" data-d="${f.id}">Delete</button></div>${ts.length ? ts.map(t => `<div class="srow"><a class="grow" href="#/tests/${t.id}">${h(t.name)}</a></div>`).join('') : '<div class="muted small" style="padding-top:8px">No tests in this folder. Choose it when you create or edit a test.</div>'}</div>`; }).join('') : '<div class="card empty">No folders yet.</div>'}</div>`);
  const ask = (title, val = '') => new Promise(res => { const m = modal(`<h2>${title}</h2><form><label class="field"><span>Folder name</span><input type="text" id="v" value="${h(val)}" required autofocus></label><div class="foot"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Save</button></div></form>`); $('form', m).onsubmit = e => { e.preventDefault(); m.onclose = null; const v = $('#v', m).value.trim(); m.close(); res(v); }; });
  $('#nf').onclick = async () => { const v = await ask('New folder'); if (v) { await DB.put('folders', { id: uid(), name: v }); folders(); } };
  $$('[data-r]').forEach(b => b.onclick = async () => { const f = F.find(x => x.id === b.dataset.r); const v = await ask('Rename folder', f.name); if (v) { f.name = v; await DB.put('folders', f); folders(); } });
  $$('[data-d]').forEach(b => b.onclick = async () => { if (await confirmBox('Delete this folder? Tests inside are kept.')) { for (const t of T.filter(t => t.folderId === b.dataset.d)) { t.folderId = ''; await DB.put('tests', t); } await DB.del('folders', b.dataset.d); folders(); } });
}

/* ---------- tests list ---------- */
async function testsList() {
  const [T, S, F] = await Promise.all([DB.all('tests'), DB.all('sessions'), DB.all('folders')]);
  T.sort((a, b) => b.created - a.created);
  shell('tests', `<div class="page"><div class="pagehead"><h1>Tests</h1><div class="actions"><a class="btn primary" href="#/tests/new">+ New test</a></div></div>
    ${T.length ? `<div class="card" style="padding:0"><table class="t"><tr><th>Test</th><th>Folder</th><th class="r">Sessions</th><th>Created</th><th></th></tr>${T.map(t => `<tr class="click" data-id="${t.id}"><td><b>${h(t.name)}</b></td><td>${h((F.find(f => f.id === t.folderId) || {}).name || '—')}</td><td class="r">${S.filter(s => s.testId === t.id).length}</td><td>${fmtDate(t.created)}</td><td class="r"><button class="btn sm" data-copy="${t.id}">Copy link</button></td></tr>`).join('')}</table></div>` : '<div class="card empty">No tests yet. <a href="#/tests/new">Create your first test</a>.</div>'}</div>`);
  $$('tr[data-id]').forEach(r => r.onclick = () => location.hash = '#/tests/' + r.dataset.id);
  $$('[data-copy]').forEach(b => b.onclick = e => { e.stopPropagation(); copy(testLink(T.find(t => t.id === b.dataset.copy))); });
}
const copy = async txt => { try { await navigator.clipboard.writeText(txt); } catch (e) { const i = document.createElement('input'); i.value = txt; document.body.append(i); i.select(); document.execCommand('copy'); i.remove(); } toast('Link copied'); };

/* ---------- create / edit test ---------- */
async function testForm(id) {
  const F = await DB.all('folders');
  let t = id ? await DB.get('tests', id) : null;
  if (id && !t) return location.hash = '#/tests';
  const d = t ? JSON.parse(JSON.stringify(t)) : { id: uid(), name: '', desc: '', password: '', folderId: '', welcome: '', thanks: '', scenario: '', tasks: [], questions: [] };
  const sync = () => { const v = i => { const e = $('#' + i); return e ? e.value : d[i]; }; Object.assign(d, { name: v('name'), desc: v('desc'), password: v('password'), folderId: v('folderId'), welcome: v('welcome'), thanks: v('thanks'), scenario: v('scenario') });
    $$('[data-task]').forEach(e => { const k = d.tasks[+e.dataset.task]; k.title = $('.tt', e).value; k.instructions = $('.ti', e).value; k.url = $('.tu', e).value; });
    $$('[data-q]').forEach(e => { const k = d.questions[+e.dataset.q]; k.text = $('.qt', e).value; const o = $$('.qo-i', e); if (o.length) k.options = o.map(x => x.value); }); };
  const optRows = o => (o || []).map((v, j) => `<div class="opt-row"><input type="text" class="qo-i" value="${h(v)}" placeholder="Choice ${j + 1}">${j >= 2 ? `<button type="button" class="btn sm danger" data-ro="${j}" aria-label="Delete choice ${j + 1}">Delete</button>` : ''}</div>`).join('');
  const draw = () => {
    d.questions.forEach(k => { if (k.type === 'choice') { k.options = k.options || []; while (k.options.length < 2) k.options.push(''); } });
    shell('new', `<div class="page narrow"><div class="eyebrow">${id ? 'Edit test' : 'New test'}</div><h1 style="margin:4px 0 4px">${id ? 'Edit test' : 'Create a test'}</h1><p class="muted" style="margin:0 0 18px">Define the scenario, tasks, and post-task questions. You can edit everything later.</p>
    <form id="tf"><div class="sec"><h3>Basics</h3><label class="field"><span>Test name</span><input type="text" id="name" value="${h(d.name)}" required></label>
      <label class="field"><span>Test description</span><textarea id="desc">${h(d.desc)}</textarea></label>
      <div class="two"><label class="field"><span>Test password *</span><input type="text" id="password" value="${h(d.password)}" placeholder="Participants must enter this to start" required></label>
      <label class="field"><span>Folder</span><select id="folderId"><option value="">— Unfiled —</option>${F.map(f => `<option value="${f.id}" ${f.id === d.folderId ? 'selected' : ''}>${h(f.name)}</option>`).join('')}</select></label></div></div>
    <div class="sec"><h3>Participant messaging</h3><div class="two"><label class="field"><span>Welcome message (optional)</span><textarea id="welcome">${h(d.welcome)}</textarea></label><label class="field"><span>Thank-you message (optional)</span><textarea id="thanks">${h(d.thanks)}</textarea></label></div></div>
    <div class="sec"><h3>Scenario / participant instructions</h3><textarea id="scenario" placeholder="Set the stage for the participant before they begin.">${h(d.scenario)}</textarea></div>
    <div class="sec"><h3>Tasks</h3>${d.tasks.length ? '' : '<p class="muted small">No tasks yet — add the first one below.</p>'}
      ${d.tasks.map((k, i) => `<div class="item" data-task="${i}"><div class="ih">Task ${i + 1}<button type="button" class="btn sm danger" data-rt="${i}">Remove</button></div>
        <label class="field"><span>Title</span><input type="text" class="tt" value="${h(k.title)}"></label><label class="field"><span>Instructions</span><textarea class="ti">${h(k.instructions)}</textarea></label>
        <label class="field" style="margin:0"><span>Prototype link (optional)</span><input type="url" class="tu" value="${h(k.url)}" placeholder="https://www.figma.com/proto/…"></label></div>`).join('')}
      <button type="button" class="btn" id="at">+ Add task</button></div>
    <div class="sec"><h3>Post-task questions</h3>${d.questions.length ? '' : '<p class="muted small">No questions yet.</p>'}
      ${d.questions.map((k, i) => `<div class="item" data-q="${i}"><div class="ih">${{ text: 'Text', rating: 'Rating (1–5)', choice: 'Multiple choice' }[k.type]}<button type="button" class="btn sm danger" data-rq="${i}">Remove</button></div>
        <label class="field" style="margin:0 0 8px"><span>Question</span><input type="text" class="qt" value="${h(k.text)}"></label>
        ${k.type === 'choice' ? `<div class="field" style="margin:0"><span>Choices</span><div class="opts">${optRows(k.options)}</div><button type="button" class="btn sm" data-ao>+ Add a choice</button></div>` : ''}</div>`).join('')}
      <div style="display:flex;gap:8px"><button type="button" class="btn" data-aq="text">+ Text</button><button type="button" class="btn" data-aq="rating">+ Rating</button><button type="button" class="btn" data-aq="choice">+ Multiple choice</button></div></div>
    <div class="formfoot"><a class="btn" href="${id ? '#/tests/' + id : '#/tests'}">Cancel</a><button class="btn primary">${id ? 'Save changes' : 'Create test'}</button></div></form></div>`);
    $('#at').onclick = () => { sync(); d.tasks.push({ id: uid(), title: '', instructions: '', url: '' }); draw(); };
    $$('[data-rt]').forEach(b => b.onclick = () => { sync(); d.tasks.splice(+b.dataset.rt, 1); draw(); });
    $$('[data-aq]').forEach(b => b.onclick = () => { sync(); d.questions.push({ id: uid(), type: b.dataset.aq, text: '', options: b.dataset.aq === 'choice' ? ['', ''] : [] }); draw(); });
    $$('[data-rq]').forEach(b => b.onclick = () => { sync(); d.questions.splice(+b.dataset.rq, 1); draw(); });
    $$('[data-q]').forEach(e => {
      const box = $('.opts', e); if (!box) return;
      const vals = () => $$('.qo-i', e).map(x => x.value);
      const bindDel = () => $$('[data-ro]', e).forEach(b => b.onclick = () => { const o = vals(); o.splice(+b.dataset.ro, 1); box.innerHTML = optRows(o); bindDel(); });
      bindDel();
      $('[data-ao]', e).onclick = () => { const o = vals(); o.push(''); box.innerHTML = optRows(o); bindDel(); $$('.qo-i', e).pop().focus(); };
      box.onkeydown = ev => { if (ev.key === 'Enter' && ev.target.classList.contains('qo-i')) { ev.preventDefault(); $('[data-ao]', e).click(); } };
    });
    $('#tf').onsubmit = async e => {
      e.preventDefault(); sync();
      d.tasks = d.tasks.filter(k => k.title.trim() || k.instructions.trim() || k.url.trim());
      const bad = d.questions.find(k => k.text.trim() && k.type === 'choice' && (k.options || []).filter(o => o.trim()).length < 2);
      if (bad) { toast('Each multiple choice question needs at least 2 choices'); return; }
      d.questions = d.questions.filter(k => k.text.trim()).map(k => ({ ...k, options: (k.options || []).map(o => o.trim()).filter(Boolean) }));
      if (!t) { const all = await DB.all('tests'); let s = slugify(d.name), n = 2, base = s; while (all.some(x => x.slug === s)) s = base + '-' + n++; d.slug = s; d.created = Date.now(); } else { d.slug = t.slug; d.created = t.created; }
      await DB.put('tests', d); toast(id ? 'Test updated' : 'Test created'); location.hash = '#/tests/' + d.id;
    };
  };
  draw();
}

/* ---------- results ---------- */
async function results(id) {
  const t = await DB.get('tests', id); if (!t) return location.hash = '#/tests';
  const S = (await DB.all('sessions')).filter(s => s.testId === id).sort((a, b) => b.startedAt - a.startedAt);
  const done = S.filter(s => s.status === 'complete'), rate = S.length ? Math.round(done.length / S.length * 100) : 0;
  const avg = done.length ? done.reduce((a, s) => a + s.durationMs, 0) / done.length : 0;
  const taskRows = t.tasks.map((k, i) => { const e = S.map(s => (s.taskTimes || []).find(x => x.taskId === k.id)).filter(Boolean), c = e.filter(x => x.status === 'done'), sk = e.filter(x => x.status === 'skipped');
    return `<tr><td>${i + 1}. ${h(k.title || 'Untitled task')}</td><td class="r">${e.length}</td><td class="r">${c.length}</td><td class="r">${sk.length}</td><td class="r">${c.length ? fmtDur(c.reduce((a, x) => a + (x.end - x.start), 0) / c.length) : '—'}</td></tr>`; }).join('');
  const qHTML = t.questions.map(q => { const A = S.map(s => (s.answers || {})[q.id]).filter(v => v !== undefined && v !== ''); let body = '';
    if (q.type === 'rating') { const nums = A.map(Number); body = `<div class="muted small">Rating · ${A.length} response${A.length === 1 ? '' : 's'}${A.length ? ` · average ${(nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1)}` : ''}</div>` + [5, 4, 3, 2, 1].map(n => { const c = nums.filter(x => x === n).length; return `<div class="hist"><span>${n}</span><div class="bar"><i style="width:${A.length ? c / A.length * 100 : 0}%"></i></div><span class="muted">${c} (${A.length ? Math.round(c / A.length * 100) : 0}%)</span></div>`; }).join(''); }
    else if (q.type === 'choice') body = `<div class="muted small">Multiple choice · ${A.length} response${A.length === 1 ? '' : 's'}</div>` + (q.options || []).map(o => { const c = A.filter(x => x === o).length; return `<div class="hist" style="grid-template-columns:110px 1fr 70px"><span>${h(o)}</span><div class="bar"><i style="width:${A.length ? c / A.length * 100 : 0}%"></i></div><span class="muted">${c}</span></div>`; }).join('');
    else body = `<div class="muted small">Text · ${A.length} response${A.length === 1 ? '' : 's'}</div>` + A.map(a => `<div class="ans">${h(a)}</div>`).join('');
    return `<div style="margin-bottom:18px"><b>${h(q.text)}</b>${body}</div>`; }).join('');
  shell('tests', `<div class="page"><div class="pagehead"><div><div class="eyebrow">Test</div><h1>${h(t.name)}</h1><div class="muted small">${h(t.desc)}</div></div><div class="actions"><a class="btn" href="#/tests/${t.id}/edit">Edit</a><button class="btn danger" id="dt">Delete</button></div></div>
    <div class="sec"><h3>Share with participants</h3><div class="linkrow"><input type="text" readonly id="lk" value="${h(testLink(t))}"><button class="btn" id="cp">Copy</button><a class="btn" href="${h(testLink(t))}" target="_blank" rel="noopener">Open</a></div><div class="hint">Test password: <b>${h(t.password)}</b>. Participant links work in the browser where this test was created.</div></div>
    <div class="kpis"><div><small>Sessions</small><b>${S.length}</b></div><div><small>Completion rate</small><b>${rate}%</b></div><div><small>Avg. duration</small><b>${done.length ? fmtDur(avg) : '—'}</b></div></div>
    ${t.tasks.length ? `<div class="sec"><h3>Per-task results</h3><table class="t"><tr><th>Task</th><th class="r">Starts</th><th class="r">Completed</th><th class="r">Skipped</th><th class="r">Avg. time</th></tr>${taskRows}</table></div>` : ''}
    ${t.questions.length ? `<div class="sec"><h3>Post-task results</h3>${qHTML}</div>` : ''}
    <div class="sec"><h3>Sessions</h3>${S.length ? S.map(s => `<div class="srow"><div class="grow"><b>${h(s.name || s.email)}</b> <span class="muted small">${h(s.email)}</span><div class="muted small">${fmtDate(s.startedAt)} · ${fmtDur(s.durationMs)} · ${s.status === 'complete' ? 'Complete' : 'Incomplete'}</div></div><button class="btn sm" data-view="${s.id}">View</button></div>`).join('') : '<div class="muted">No sessions yet. Share the link above — or open it yourself to record one.</div>'}</div></div>`);
  $('#cp').onclick = () => copy(testLink(t));
  $('#dt').onclick = async () => { if (await confirmBox('Delete this test and all its sessions and recordings?')) { for (const s of S) { await DB.del('sessions', s.id); await DB.del('recordings', s.id); } await DB.del('tests', t.id); location.hash = '#/tests'; } };
  $$('[data-view]').forEach(b => b.onclick = () => viewSession(t, S.find(s => s.id === b.dataset.view)));
}
async function viewSession(t, s) {
  const rec = await DB.get('recordings', s.id); const urls = [];
  const u = b => { if (!b) return ''; const x = URL.createObjectURL(b); urls.push(x); return x; };
  const sv = u(rec && rec.screen), cv = u(rec && rec.cam);
  const m = modal(`<h2>${h(s.name || s.email)} <span class="muted small">· ${fmtDate(s.startedAt)}</span></h2>
    ${sv ? `<div class="vwrap"><video id="sv" src="${sv}" controls playsinline></video>${cv ? `<video id="cv" class="pip" src="${cv}" muted playsinline></video>` : ''}</div>` : '<div class="card muted">No recording was saved for this session.</div>'}
    <h3 style="margin:16px 0 6px;font-size:13px">Tasks</h3>${(s.taskTimes || []).map(x => { const k = t.tasks.find(y => y.id === x.taskId) || {}; return `<div class="srow"><div class="grow">${h(k.title || 'Task')}</div><span class="muted small">${x.status === 'done' ? 'Completed' : 'Skipped'} · ${fmtDur(x.end - x.start)}</span><button class="btn sm" data-seek="${(x.start - s.startedAt) / 1000}">Jump</button></div>`; }).join('') || '<div class="muted small">No task data.</div>'}
    <h3 style="margin:16px 0 6px;font-size:13px">Answers</h3>${t.questions.map(q => `<div class="ans"><div class="muted small">${h(q.text)}</div>${h((s.answers || {})[q.id] ?? '—')}</div>`).join('') || '<div class="muted small">No questions.</div>'}
    <div class="foot">${sv ? `<a class="btn" href="${sv}" download="${slugify(t.name)}-${slugify(s.name || s.email)}-screen.webm">Download screen</a>${cv ? `<a class="btn" href="${cv}" download="${slugify(t.name)}-${slugify(s.name || s.email)}-webcam.webm">Download webcam</a>` : ''}` : ''}
    <button class="btn danger" id="ds" style="margin-right:auto">Delete session</button><button class="btn primary" data-close>Close</button></div>`, true);
  m.onclose = () => urls.forEach(URL.revokeObjectURL);
  const V = $('#sv', m), C = $('#cv', m);
  if (V) {
    if (s.durationMs) V.addEventListener('loadedmetadata', () => { if (!isFinite(V.duration)) { V.currentTime = 1e101; V.addEventListener('timeupdate', function f() { V.removeEventListener('timeupdate', f); V.currentTime = 0; }); } });
    if (C) { V.onplay = () => { C.currentTime = V.currentTime; C.play(); }; V.onpause = () => C.pause(); V.onseeked = () => C.currentTime = V.currentTime; V.onended = () => C.pause(); }
    $$('[data-seek]', m).forEach(b => b.onclick = () => { V.currentTime = Math.max(0, +b.dataset.seek); V.play(); });
  }
  $('#ds', m).onclick = async () => { if (await confirmBox('Delete this session and its recording?')) { await DB.del('sessions', s.id); await DB.del('recordings', s.id); m.close(); results(t.id); } };
}

/* ---------- participant flow ---------- */
const figmaEmbed = u => /figma\.com\/(proto|file|design|board)/.test(u) ? 'https://www.figma.com/embed?embed_host=share&url=' + encodeURIComponent(u) : u;
function pShell(inner) { app.innerHTML = inner; }
async function participantFlow(slug) {
  const t = (await DB.all('tests')).find(x => x.slug === slug);
  if (!t) return pShell(`<div class="center"><div class="login">${logoHTML()}<h2 style="margin:20px 0 8px">Test not found</h2><p class="muted">This link doesn't match a test in this browser. Open it in the same browser where the test was created.</p></div></div>`);
  const S = { start: 0, email: '', name: '', taskTimes: [], answers: {}, id: uid() };
  const intro = () => {
    const mins = Math.max(2, t.tasks.length * 2 + 1);
    pShell(`<div class="pwrap"><div class="eyebrow">Unmoderated session</div><h1>${h(t.name)}</h1>
      <p>This session is recorded (your screen and voice). It will not be shared outside of the company.</p>
      ${t.desc ? `<p>${h(t.desc)}</p>` : ''}${t.welcome ? `<p style="color:var(--text);white-space:pre-wrap">${h(t.welcome)}</p>` : ''}
      <p>No one is here live with you, so please talk through your thoughts out loud as much as you can.</p>
      ${t.scenario ? `<div class="box"><h4>Scenario</h4><p>${h(t.scenario)}</p></div>` : ''}
      <div class="box"><h4>What to expect</h4><ul><li>${t.tasks.length} task${t.tasks.length === 1 ? '' : 's'} to work through</li><li>Takes about ${mins} minutes</li><li>Your screen, webcam, and microphone will be recorded</li><li>When prompted, choose <b>This tab</b> to share your screen</li><li>There are no right or wrong answers — we're testing the design, not you</li></ul></div>
      <form id="pf"><div class="err" id="er"></div><label class="field"><span>Email address</span><input type="email" id="em" placeholder="you@example.com" required><div class="hint">We use this to match your responses to your account.</div></label>
      <label class="field"><span>Test password</span><input type="password" id="pw" required></label><button class="btn primary">Start test</button></form></div>`);
    $('#pf').onsubmit = async e => { e.preventDefault(); if ($('#pw').value !== t.password) return $('#er').textContent = 'That password is not correct.';
      S.email = $('#em').value.trim(); const P = await DB.all('participants'); let p = P.find(x => (x.email || '').toLowerCase() === S.email.toLowerCase());
      if (!p) { p = { id: uid(), name: S.email.split('@')[0], email: S.email, company: '', units: '', notes: '', created: Date.now() }; await DB.put('participants', p); }
      S.name = p.name; consent(); };
  };
  const consent = (msg = '') => {
    pShell(`<div class="center"><div style="max-width:420px;text-align:center"><div class="eyebrow">Step 1</div><h1 style="font-size:22px;margin:8px 0 10px">Ready to start the test</h1>
      <p class="muted">Your browser will ask for camera and microphone access, then for a screen to share. Choose <b style="color:var(--text)">This tab</b>. Recording starts as soon as both are granted.</p>
      <div class="err">${h(msg)}</div><button class="btn primary" id="go">Start recording &amp; begin test</button><p class="muted small" style="margin-top:14px">Closing this tab will end the session.</p></div></div>`);
    $('#go').onclick = startRecording;
  };
  let camStream, screenStream, recS, recC, chS = [], chC = [], ended = false;
  const mime = () => ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
  async function startRecording() {
    $('#go').disabled = true;
    try {
      camStream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (e) { return consent('We could not access your camera and microphone. Please allow access and try again.'); }
    try {
      screenStream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 15 }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include' });
    } catch (e) { camStream.getTracks().forEach(x => x.stop()); return consent('Screen sharing was not granted. Please choose a tab or window to share and try again.'); }
    const mt = mime(), opt = mt ? { mimeType: mt } : {};
    const sIn = new MediaStream([...screenStream.getVideoTracks(), ...camStream.getAudioTracks()]);
    recS = new MediaRecorder(sIn, { ...opt, videoBitsPerSecond: 2.5e6 }); recC = new MediaRecorder(new MediaStream(camStream.getVideoTracks()), { ...opt, videoBitsPerSecond: 8e5 });
    recS.ondataavailable = e => e.data.size && chS.push(e.data); recC.ondataavailable = e => e.data.size && chC.push(e.data);
    recS.start(1000); recC.start(1000); S.start = Date.now(); S.mime = mt || 'video/webm';
    screenStream.getVideoTracks()[0].addEventListener('ended', () => { if (!ended && taskIdx < t.tasks.length) { toast('Screen sharing stopped'); taskIdx = t.tasks.length; finishTasks(); } });
    runTask(0);
  }
  let taskIdx = 0, tStart = 0;
  function runTask(i) {
    taskIdx = i; if (i >= t.tasks.length) return finishTasks();
    const k = t.tasks[i]; tStart = Date.now(); const last = i === t.tasks.length - 1;
    app.innerHTML = `<div class="session"><div class="stage">${k.url ? `<iframe src="${h(figmaEmbed(k.url))}" allow="clipboard-write; fullscreen"></iframe>` : `<div class="eyebrow">Task ${i + 1} of ${t.tasks.length}</div><h1>${h(k.title)}</h1><p>${h(k.instructions)}</p>`}<div class="rec"><i></i>Recording screen + webcam + mic</div></div>
      <aside class="ssb"><div class="eyebrow">Task ${i + 1} of ${t.tasks.length}</div><h2>${h(k.title || 'Task')}</h2><p>${h(k.instructions)}</p>${k.url ? `<a class="small" href="${h(k.url)}" target="_blank" rel="noopener">Prototype not loading? Open in a new tab ↗</a>` : ''}<div class="sp"></div><video id="me" muted autoplay playsinline></video>
      <button class="btn primary block" id="dn">${last ? 'Done — continue' : 'Done — next task'}</button><button class="btn block" id="sk">Skip</button></aside></div>`;
    $('#me').srcObject = camStream;
    const next = st => { S.taskTimes.push({ taskId: k.id, start: tStart, end: Date.now(), status: st }); runTask(i + 1); };
    $('#dn').onclick = () => next('done'); $('#sk').onclick = () => next('skipped');
  }
  function stopRec() {
    ended = true;
    const stop = r => new Promise(res => { if (!r || r.state === 'inactive') return res(); r.onstop = res; r.stop(); });
    return Promise.all([stop(recS), stop(recC)]).then(() => { [camStream, screenStream].forEach(s => s && s.getTracks().forEach(x => x.stop())); });
  }
  async function finishTasks() {
    pShell(`<div class="center"><p class="muted">Saving your recording…</p></div>`);
    await stopRec();
    S.endedAt = Date.now(); S.durationMs = S.endedAt - S.start;
    const rec = { id: S.id, screen: new Blob(chS, { type: S.mime }), cam: new Blob(chC, { type: S.mime }) };
    const base = { id: S.id, testId: t.id, email: S.email, name: S.name, startedAt: S.start, durationMs: S.durationMs, taskTimes: S.taskTimes, answers: {}, status: 'incomplete' };
    try { await DB.put('recordings', rec); } catch (e) { console.warn('recording not saved', e); }
    await DB.put('sessions', base); questions(base);
  }
  function questions(base) {
    if (!t.questions.length) return thanks(base);
    pShell(`<div class="pwrap" style="max-width:520px"><div class="eyebrow">Last step</div><h1 style="font-size:22px">A few questions</h1><form id="qf" style="margin-top:14px">${t.questions.map(q => `<div class="qcard" data-qid="${q.id}"><div>${h(q.text)}</div>${q.type === 'text' ? '<textarea></textarea>' : q.type === 'rating' ? `<div class="rate">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-v="${n}">${n}</button>`).join('')}</div>` : (q.options || []).map(o => `<button type="button" class="opt" data-v="${h(o)}">${h(o)}</button>`).join('')}</div>`).join('')}
      <div style="text-align:right"><button class="btn primary">Submit answers</button></div></form></div>`);
    $$('.qcard').forEach(c => $$('[data-v]', c).forEach(b => b.onclick = () => { $$('[data-v]', c).forEach(x => x.classList.remove('on')); b.classList.add('on'); }));
    $('#qf').onsubmit = async e => { e.preventDefault(); $$('.qcard').forEach(c => { const ta = $('textarea', c), on = $('.on', c); base.answers[c.dataset.qid] = ta ? ta.value.trim() : on ? on.dataset.v : ''; }); thanks(base); };
  }
  async function thanks(base) {
    base.status = 'complete'; await DB.put('sessions', base);
    pShell(`<div class="center"><div style="max-width:440px;text-align:center"><div style="font-size:42px">🎉</div><h1 style="font-size:26px;margin:6px 0 10px">Thank you!</h1><p class="muted" style="white-space:pre-wrap">${h(t.thanks || 'Your responses and recording have been saved. You can close this tab.')}</p></div></div><canvas class="confetti"></canvas>`);
    confetti($('canvas.confetti'));
  }
  intro();
}
function confetti(c) {
  const x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight; const col = ['#4a8c50', '#7cc283', '#f5c542', '#e5484d', '#5b8def', '#fff'];
  const P = Array.from({ length: 160 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * .5, r: 4 + Math.random() * 6, vx: -1.5 + Math.random() * 3, vy: 2 + Math.random() * 4, a: Math.random() * 6, va: -.2 + Math.random() * .4, c: col[Math.random() * col.length | 0] }));
  let f = 0; (function tick() { x.clearRect(0, 0, c.width, c.height); P.forEach(p => { p.x += p.vx; p.y += p.vy; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * .6); x.restore(); }); if (++f < 260 && c.isConnected) requestAnimationFrame(tick); else c.remove(); })();
}

/* ---------- router ---------- */
async function route() {
  const hash = location.hash.replace(/^#/, '') || '/', p = hash.split('/').filter(Boolean);
  if (p[0] === 't' && p[1]) return participantFlow(decodeURIComponent(p[1]));
  if (!authed()) return loginView();
  try {
    if (!p.length) return dashboard();
    if (p[0] === 'participants') return participants();
    if (p[0] === 'folders') return folders();
    if (p[0] === 'tests') { if (!p[1]) return testsList(); if (p[1] === 'new') return testForm(); if (p[2] === 'edit') return testForm(p[1]); return results(p[1]); }
    dashboard();
  } catch (e) { console.error(e); app.innerHTML = `<div class="center"><p class="muted">Something went wrong: ${h(e.message)}</p></div>`; }
}
addEventListener('hashchange', route); route();
