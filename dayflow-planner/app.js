(function () {
  const STORAGE_KEY = 'dayflow_original_v3';
  const SETTINGS_KEY = 'dayflow_color_settings';

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  // Color-ONLY presets (NO full themes inside Dayflow — themes live separately in themes.html)
  const COLOR_PRESETS = [
    { name: 'Forest',  primary: '#2f6351', secondary: '#d4914b' },
    { name: 'Ocean',   primary: '#1d6f8a', secondary: '#e0a458' },
    { name: 'Cobalt',  primary: '#2563eb', secondary: '#14b8a6' },
    { name: 'Coral',   primary: '#c85a47', secondary: '#e3b261' },
    { name: 'Plum',    primary: '#7c4d8a', secondary: '#d98a6c' },
    { name: 'Rose',    primary: '#b85d79', secondary: '#e09f7d' },
    { name: 'Teal',    primary: '#0f766e', secondary: '#ca8a04' },
    { name: 'Amber',   primary: '#b45309', secondary: '#2f6351' },
  ];

  const PASTELS = [
    { bg: '#e8f3ef', border: '#c9e2d8', wave: 'rgba(87, 150, 122, 0.28)',  petal: '#4f8f73' },
    { bg: '#e7f1f8', border: '#c9deee', wave: 'rgba(102, 165, 212, 0.28)', petal: '#5e99c9' },
    { bg: '#f6efe2', border: '#e6d6bc', wave: 'rgba(212, 145, 75, 0.28)',  petal: '#c98845' },
    { bg: '#f2ecf9', border: '#ded1f0', wave: 'rgba(154, 126, 199, 0.26)', petal: '#8e71bd' },
    { bg: '#f9ebee', border: '#ecd0d7', wave: 'rgba(201, 118, 140, 0.26)', petal: '#c06b82' },
    { bg: '#faf4dd', border: '#ebe0b7', wave: 'rgba(214, 184, 86, 0.28)',  petal: '#bda042' },
  ];

  const IDEAS_LIBRARY = [
    { name: 'Morning sunlight',  sub: '10 min outside',   category: 'Health', pastel: 2 },
    { name: 'Vitamin D + water', sub: 'After breakfast',  category: 'Health', pastel: 0 },
    { name: 'Stretch & posture', sub: '15 min flow',      category: 'Health', pastel: 1 },
    { name: 'Deep breathing',    sub: '5 quiet minutes',  category: 'Health', pastel: 0 },
    { name: 'Learn 1 skill',     sub: '25 min focus',     category: 'Growth', pastel: 3 },
    { name: 'Plan tomorrow',     sub: '3 top priorities', category: 'Growth', pastel: 5 },
    { name: 'Gratitude list',    sub: '3 quiet lines',    category: 'Mind',   pastel: 4 },
    { name: 'Digital sunset',    sub: 'Screens off 10:30', category: 'Mind',  pastel: 1 },
  ];

  const LIFE_AREAS = [
    { key: 'health',   label: 'Health',   color: '#2f8566' },
    { key: 'mind',     label: 'Mind',     color: '#7e63b8' },
    { key: 'growth',   label: 'Growth',   color: '#c98845' },
    { key: 'travel',   label: 'Travel',   color: '#3c8bc4' },
    { key: 'creative', label: 'Creative', color: '#c0627e' },
  ];

  const HOURS = Array.from({ length: 18 }, (_, i) => i + 6);

  function loadSettings() {
    const def = {
      primary: '#2f6351',
      secondary: '#d4914b',
      font: 'serif',
      density: 'cozy',
      graphics: { smooth: true, grid: true, glow: true, animate: true, labels: true },
    };
    try {
      const p = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
      if (p) return { ...def, ...p, graphics: { ...def.graphics, ...(p.graphics || {}) } };
    } catch (e) {}
    return def;
  }
  let settings = loadSettings();

  function applySettings() {
    const root = document.documentElement;
    root.style.setProperty('--accent', settings.primary || '#2f6351');
    root.style.setProperty('--accent-2', settings.secondary || '#d4914b');
    root.setAttribute('data-font', settings.font || 'serif');
    root.setAttribute('data-density', settings.density || 'cozy');
    const meta = document.getElementById('themeColorMeta');
    if (meta) meta.setAttribute('content', '#f4f6f2');
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {}
  }
  applySettings();

  function toKey(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  function fromKey(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
  function addDays(k, n) { const dt = fromKey(k); dt.setDate(dt.getDate() + n); return toKey(dt); }
  function getMonday(k) { const dt = fromKey(k); dt.setDate(dt.getDate() + (dt.getDay() === 0 ? -6 : 1 - dt.getDay())); return toKey(dt); }
  function fmtDateNice(k) { return fromKey(k).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }); }
  function fmtHour(h) { return `${h % 12 || 12}:00 ${h >= 12 ? 'PM' : 'AM'}`; }
  function fmtRange(s, dur) {
    const f = (v) => { const hh = Math.floor(v), mm = Math.round((v - hh) * 60); return `${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${hh >= 12 && hh < 24 ? 'PM' : 'AM'}`; };
    return `${f(s)} – ${f(s + dur)}`;
  }
  function uid() { return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4); }
  function esc(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }
  function daysUntil(k) { return Math.max(0, Math.round((fromKey(k) - fromKey(TODAY)) / 86400000)); }

  const TODAY = toKey(new Date());

  function seed() {
    const makeLog = (rate, offset) => {
      const o = {};
      for (let i = 1; i <= 90; i++) if (Math.sin(i * 1.9 + offset) * 0.5 + 0.5 < rate) o[addDays(TODAY, -i)] = true;
      return o;
    };
    const l1 = makeLog(0.85, 1); l1[TODAY] = true;
    const l2 = makeLog(0.68, 3); l2[TODAY] = true;
    const l3 = makeLog(0.74, 5);
    const l4 = makeLog(0.71, 7); l4[TODAY] = true;
    const l5 = makeLog(0.60, 9);
    const l6 = makeLog(0.66, 11); l6[TODAY] = true;

    return {
      userName: 'Mihir',
      visionQuote: 'Build calmly, live fully, stay consistent.',
      xp: 80,
      habitCat: 'All',
      countdown: { title: 'Goa getaway', date: addDays(TODAY, 47) },
      energy: [68, 74, 80, 62, 76, 84, 72],
      balance: { health: 82, mind: 74, growth: 78, travel: 58, creative: 76 },
      habits: [
        { id: 'h1', name: 'Drink water',     sub: '8 glasses',   category: 'Health', pastel: 1, log: l1 },
        { id: 'h2', name: 'Morning walk',    sub: '30 minutes',  category: 'Health', pastel: 0, log: l2 },
        { id: 'h3', name: 'Read 20 pages',   sub: 'Calm focus',  category: 'Mind',   pastel: 3, log: l3 },
        { id: 'h4', name: 'Plan tomorrow',   sub: 'Top 3 tasks', category: 'Growth', pastel: 2, log: l4 },
        { id: 'h5', name: 'Call family',     sub: 'Check in',    category: 'Mind',   pastel: 4, log: l5 },
        { id: 'h6', name: 'Journal 3 lines', sub: 'Evening',     category: 'Mind',   pastel: 5, log: l6 },
      ],
      goals: [
        { id: 'g1', title: 'Meditate 100 times',      current: 42, target: 100, unit: 'sessions',   color: '#2f8566' },
        { id: 'g2', title: 'Launch my personal app',  current: 4,  target: 5,   unit: 'milestones', color: '#c0627e' },
        { id: 'g3', title: 'Read 12 books this year', current: 5,  target: 12,  unit: 'books',      color: '#c98845' },
      ],
      tasks: [
        { id: uid(), date: TODAY, text: 'Morning sunlight & hydration',     slot: 'morning',   tag: 'health', done: true },
        { id: uid(), date: TODAY, text: 'Deep work on personal project',    slot: 'morning',   tag: 'work',   done: true },
        { id: uid(), date: TODAY, text: 'Review weekly goals & priorities', slot: 'afternoon', tag: 'growth', done: false },
        { id: uid(), date: TODAY, text: 'Walk & stretch break',             slot: 'afternoon', tag: 'health', done: false },
        { id: uid(), date: TODAY, text: 'Read 20 pages & evening journal',  slot: 'evening',   tag: 'mind',   done: false },
      ],
      blocks: [
        { id: uid(), date: TODAY, title: 'Coffee & journaling', start: 7.5, duration: 0.5, done: true },
        { id: uid(), date: TODAY, title: 'Deep focus block',    start: 10,  duration: 2,   done: true },
        { id: uid(), date: TODAY, title: 'Lunch & slow walk',   start: 13,  duration: 1,   done: false },
        { id: uid(), date: TODAY, title: 'Creative planning',   start: 16,  duration: 1,   done: false },
      ],
      notes: { [TODAY]: 'Keep today light, intentional, and proud of small wins.' },
    };
  }

  function loadState() {
    try {
      const p = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (p && Array.isArray(p.habits) && Array.isArray(p.tasks)) return p;
    } catch (e) {}
    const s = seed();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (e) {}
    return s;
  }
  function saveState() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} }

  let state = loadState();
  let selectedDate = TODAY;
  let activeTab = 'home';
  let calendarMonth = new Date(fromKey(TODAY).getFullYear(), fromKey(TODAY).getMonth(), 1);
  let timerMode = 'focus', timerSec = 25 * 60, timerId = null;

  function fmtTimer(s) { return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
  function greeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
  function currentSlot() { const h = new Date().getHours(); return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'; }
  function computeStreak(h) { let s = 0, c = h.log[TODAY] ? TODAY : addDays(TODAY, -1); while (h.log[c]) { s++; c = addDays(c, -1); } return s; }
  function overallStreak() { let s = 0, c = state.habits.some((h) => h.log[TODAY]) ? TODAY : addDays(TODAY, -1); while (state.habits.some((h) => h.log[c])) { s++; c = addDays(c, -1); } return s; }

  // Snackbar toast with optional Undo callback (open-ui resilient feedback)
  function showToast(msg, onUndo) {
    const el = document.getElementById('toast');
    if (onUndo) {
      el.innerHTML = `<span>${esc(msg)}</span><button type="button" class="toast-undo" id="toastUndoBtn">Undo</button>`;
      el.querySelector('#toastUndoBtn').onclick = () => {
        el.classList.add('hidden');
        onUndo();
      };
    } else {
      el.textContent = msg;
    }
    el.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('hidden'), onUndo ? 3800 : 2000);
  }

  function popXP(x, y, txt = '+10 XP') {
    const el = document.createElement('div');
    el.className = 'xp-pop'; el.textContent = txt;
    el.style.left = `${x || window.innerWidth / 2}px`; el.style.top = `${y || 240}px`;
    document.body.appendChild(el); setTimeout(() => el.remove(), 900);
  }

  function ringSvg(pct, size = 38, color = 'var(--accent)', stroke = 4) {
    const r = (size - stroke - 2) / 2, circ = 2 * Math.PI * r, off = circ * (1 - Math.min(1, Math.max(0, pct) / 100));
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg);flex-shrink:0;">
      <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--surface-soft)" stroke-width="${stroke}"/>
      <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${off}" class="${settings.graphics.glow ? 'svg-glow' : ''}"/>
    </svg>`;
  }

  function smoothAreaChartSvg(values, labels, counts) {
    const W = 520, H = 196, padL = 36, padR = 20, padT = 24, padB = 34;
    const gW = W - padL - padR, gH = H - padT - padB;
    const maxV = Math.max(100, ...values);
    const pts = values.map((v, i) => ({
      x: padL + (i / (values.length - 1)) * gW,
      y: padT + gH - (v / maxV) * gH,
      v, lbl: labels[i], cnt: counts[i],
    }));

    let linePath = '';
    if (settings.graphics.smooth) {
      linePath = pts.reduce((acc, p, i) => {
        if (i === 0) return `M${p.x},${p.y}`;
        const prev = pts[i - 1];
        const cx = (prev.x + p.x) / 2;
        return `${acc} C${cx},${prev.y} ${cx},${p.y} ${p.x},${p.y}`;
      }, '');
    } else {
      linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
    }
    const areaPath = `${linePath} L${pts[pts.length - 1].x},${padT + gH} L${pts[0].x},${padT + gH} Z`;
    const grid = settings.graphics.grid
      ? [0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = padT + gH * (1 - f);
          return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border)" stroke-dasharray="${f === 0 ? '' : '3 4'}"/><text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="var(--text-soft)">${Math.round(f * 100)}%</text>`;
        }).join('')
      : '';
    const last = pts[pts.length - 1];

    return {
      pts, padT, gH, W, padL, padR,
      svg: `<svg id="trendSvg" viewBox="0 0 ${W} ${H}" class="chart-svg ${settings.graphics.glow ? 'glow-on' : ''} ${settings.graphics.animate ? 'anim-on' : ''}" role="img" aria-label="Interactive weekly completion trend">
        <defs>
          <linearGradient id="dfAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.02"/>
          </linearGradient>
        </defs>
        ${grid}
        <path d="${areaPath}" fill="url(#dfAreaGrad)"/>
        <path d="${linePath}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="svg-glow chart-draw"/>
        <line id="scrubGuide" x1="${last.x}" y1="${padT}" x2="${last.x}" y2="${padT + gH}" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.55"/>
        <circle id="scrubDot" cx="${last.x}" cy="${last.y}" r="7.5" fill="var(--accent)" opacity="0.22"/>
        ${pts.map((p, i) => `
          <g class="chart-pt" data-pt-idx="${i}">
            <circle cx="${p.x}" cy="${p.y}" r="4.8" fill="var(--surface)" stroke="var(--accent)" stroke-width="2.5"/>
            ${settings.graphics.labels ? `<text x="${p.x}" y="${p.y - 10}" text-anchor="middle" font-size="11" font-weight="650" fill="var(--text)">${p.v}%</text>` : ''}
            <text x="${p.x}" y="${H - 10}" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--text-muted)">${p.lbl}</text>
          </g>
        `).join('')}
      </svg>`,
    };
  }

  function donutCategorySvg() {
    const cats = ['Health', 'Mind', 'Growth'];
    const colors = ['var(--accent)', 'var(--accent-2)', '#5e99c9'];
    const counts = cats.map((cat) => state.habits.filter((h) => h.category === cat).length);
    const total = counts.reduce((a, b) => a + b, 0) || 1;
    const size = 148, r = 52, cx = 74, cy = 74, circ = 2 * Math.PI * r;
    let offset = 0;
    const segs = counts.map((cnt, i) => {
      const dash = (cnt / total) * circ;
      const seg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${colors[i]}" stroke-width="18" stroke-dasharray="${dash} ${circ}" stroke-dashoffset="${-offset}" stroke-linecap="butt"/>`;
      offset += dash;
      return seg;
    }).join('');
    return `
      <div class="donut-layout">
        <div class="ring-box">
          <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg);">
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--surface-soft)" stroke-width="18"/>
            ${segs}
          </svg>
          <div class="ring-center"><span>${total}</span><span style="font-size:10.5px;font-weight:550;color:var(--text-muted);">habits</span></div>
        </div>
        <div class="donut-legend">
          ${cats.map((cat, i) => `<div class="dl-row"><span class="dl-left"><span class="dl-dot" style="background:${colors[i]};"></span>${cat}</span><strong class="tabular">${counts[i]} (${Math.round((counts[i] / total) * 100)}%)</strong></div>`).join('')}
        </div>
      </div>
    `;
  }

  function radarBalanceSvg() {
    const cx = 100, cy = 100, maxR = 72, n = LIFE_AREAS.length;
    const pt = (i, r) => {
      const a = (i * 2 * Math.PI) / n - Math.PI / 2;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    };
    const grids = [0.33, 0.66, 1].map((f) => `<polygon points="${LIFE_AREAS.map((_, i) => pt(i, maxR * f).join(',')).join(' ')}" fill="none" stroke="var(--border)" stroke-dasharray="${f === 1 ? '' : '3 3'}"/>`).join('');
    const spokes = LIFE_AREAS.map((_, i) => { const [x, y] = pt(i, maxR); return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--border)"/>`; }).join('');
    const vals = LIFE_AREAS.map((a, i) => pt(i, ((state.balance[a.key] || 60) / 100) * maxR));
    const labels = LIFE_AREAS.map((a, i) => { const [x, y] = pt(i, maxR + 18); return `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text-muted)">${a.label}</text>`; }).join('');
    return `<svg viewBox="-24 0 248 200" style="width:100%;max-width:244px;height:auto;margin:0 auto;display:block;" class="${settings.graphics.glow ? 'glow-on' : ''}">
      ${grids}${spokes}
      <polygon points="${vals.map((p) => p.join(',')).join(' ')}" fill="var(--accent)" fill-opacity="0.22" stroke="var(--accent)" stroke-width="2.5" class="svg-glow"/>
      ${vals.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.2" fill="var(--surface)" stroke="var(--accent)" stroke-width="2.2"/>`).join('')}
      ${labels}
    </svg>`;
  }

  function flowerSvg(color) {
    return `<svg class="habit-flower" viewBox="0 0 40 40" fill="none">
      <path d="M20 38V20" stroke="#4f7c60" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M20 30c-5-.5-8-3.5-8-7.5 4 .5 8 3 8 7.5z" fill="#6ca380"/>
      <circle cx="20" cy="11" r="5" fill="${color}" opacity="0.9"/><circle cx="13" cy="16" r="5" fill="${color}" opacity="0.82"/>
      <circle cx="27" cy="16" r="5" fill="${color}" opacity="0.82"/><circle cx="15.5" cy="23" r="4.8" fill="${color}" opacity="0.82"/>
      <circle cx="24.5" cy="23" r="4.8" fill="${color}" opacity="0.82"/><circle cx="20" cy="17" r="4.2" fill="#fde68a"/>
    </svg>`;
  }

  function heroArtSvg(doneCount) {
    const xs = [26, 76, 134, 192, 256, 322, 384, 442], cols = ['#e8a4b2', '#f5d27a', '#95c9b3', '#ebb585', '#bba6de', '#e8a4b2', '#f5d27a', '#8ec4e8'];
    const flowers = Array.from({ length: Math.min(doneCount, 8) }, (_, i) => `<g transform="translate(${xs[i]},${132 + (i % 2) * 8})"><line x1="0" y1="0" x2="0" y2="26" stroke="#4d7f62" stroke-width="2"/><circle cx="0" cy="-2" r="5.5" fill="${cols[i]}"/><circle cx="0" cy="-2" r="2" fill="#fff"/></g>`).join('');
    return `<svg class="hero-art" viewBox="0 0 500 180" preserveAspectRatio="xMidYMax slice">
      <circle cx="430" cy="48" r="26" fill="var(--accent-2)" opacity="0.42"/>
      <path d="M0 128 Q110 92 230 124 T500 112 L500 180 L0 180 Z" fill="var(--accent)" opacity="0.13"/>
      <path d="M0 146 Q150 118 300 146 T500 132 L500 180 L0 180 Z" fill="var(--accent)" opacity="0.22"/>
      ${flowers}
    </svg>`;
  }

  // Draggable pull-down Bottom Sheet (open-ui)
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalCard = document.getElementById('modalCard');

  function openModal(html, onMount) {
    modalCard.style.transform = '';
    modalCard.classList.remove('dragging');
    modalCard.innerHTML = `<div class="sheet-drag-zone" id="sheetDragZone" aria-hidden="true"><div class="sheet-handle"></div></div>${html}`;
    modalBackdrop.classList.remove('hidden');

    const dz = modalCard.querySelector('#sheetDragZone');
    if (dz) {
      let startY = 0, dy = 0, active = false;
      dz.addEventListener('pointerdown', (e) => {
        active = true; startY = e.clientY; dy = 0;
        modalCard.classList.add('dragging');
        dz.setPointerCapture(e.pointerId);
      });
      dz.addEventListener('pointermove', (e) => {
        if (!active) return;
        dy = Math.max(0, e.clientY - startY);
        modalCard.style.transform = `translateY(${dy}px)`;
      });
      const finish = () => {
        if (!active) return;
        active = false;
        modalCard.classList.remove('dragging');
        if (dy > 90) {
          closeModal();
        } else {
          modalCard.style.transform = '';
        }
      };
      dz.addEventListener('pointerup', finish);
      dz.addEventListener('pointercancel', finish);
    }

    if (onMount) onMount(modalCard);
  }
  function closeModal() {
    modalCard.style.transform = '';
    modalBackdrop.classList.add('hidden');
    modalCard.innerHTML = '';
  }
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) { e.preventDefault(); e.stopPropagation(); closeModal(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modalBackdrop.classList.contains('hidden')) closeModal(); });

  // Swipe-to-Complete & Swipe-to-Delete gesture binder (open-ui)
  function bindSwipeTasks(container) {
    container.querySelectorAll('[data-swipe-id]').forEach((row) => {
      const id = row.dataset.swipeId;
      let startX = 0, startY = 0, dx = 0, dragging = false, decided = false;

      row.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        startX = e.clientX; startY = e.clientY; dx = 0; dragging = true; decided = false;
      });
      row.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const mx = e.clientX - startX;
        const my = e.clientY - startY;
        if (!decided) {
          if (Math.abs(my) > Math.abs(mx) && Math.abs(my) > 8) { dragging = false; return; }
          if (Math.abs(mx) > 10) { decided = true; row.classList.add('dragging'); }
        }
        if (decided) {
          dx = Math.max(-110, Math.min(110, mx));
          row.style.transform = `translateX(${dx}px)`;
        }
      });
      const end = () => {
        if (!dragging) return;
        dragging = false;
        row.classList.remove('dragging');
        if (dx > 72) {
          const t = state.tasks.find((x) => x.id === id);
          if (t) { t.done = !t.done; saveState(); render(); showToast(t.done ? 'Task done' : 'Task reopened'); }
        } else if (dx < -72) {
          deleteTaskWithUndo(id);
        } else {
          row.style.transform = '';
        }
      };
      row.addEventListener('pointerup', end);
      row.addEventListener('pointercancel', end);
    });
  }

  function deleteTaskWithUndo(id) {
    const idx = state.tasks.findIndex((x) => x.id === id);
    if (idx === -1) return;
    const removed = state.tasks.splice(idx, 1)[0];
    saveState(); render();
    showToast('Task removed', () => {
      state.tasks.splice(idx, 0, removed);
      saveState(); render();
    });
  }

  let lastTab = null;
  function render(animate = false) {
    const tabChanged = lastTab !== activeTab;
    const prevY = window.scrollY;
    lastTab = activeTab;
    document.querySelectorAll('.tab-btn').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === activeTab ? 'true' : 'false'));
    const main = document.getElementById('mainContent');
    const doStagger = animate || tabChanged;
    if (activeTab === 'home') renderHome(main, doStagger);
    else if (activeTab === 'dashboard') renderDashboard(main, doStagger);
    else if (activeTab === 'today') renderToday(main, doStagger);
    else if (activeTab === 'calendar') renderCalendar(main, doStagger);
    else renderSettings(main, doStagger);
    try { window.scrollTo({ top: tabChanged ? 0 : prevY, behavior: 'instant' }); }
    catch (e) { window.scrollTo(0, tabChanged ? 0 : prevY); }
  }

  // 1. HOME
  function renderHome(c, stg) {
    const s = (i) => (stg ? `stagger" style="--i:${i}` : '');
    const doneH = state.habits.filter((h) => h.log[TODAY]).length;
    const totalH = state.habits.length;
    const vis = state.habitCat === 'All' ? state.habits : state.habits.filter((h) => h.category === state.habitCat);
    const cdDays = String(daysUntil(state.countdown.date)).padStart(2, '0');

    c.innerHTML = `
      <section class="hero-banner ${s(0)}">
        ${heroArtSvg(doneH)}
        <div class="hero-top">
          <div>
            <h1 class="hero-greeting" id="editNameBtn">${greeting()}, ${esc(state.userName)}</h1>
            <p class="hero-sub">${fmtDateNice(TODAY)} · ${doneH} of ${totalH} in bloom</p>
          </div>
          <div class="hero-pills">
            <span class="frosted-pill">🔥 ${overallStreak()}</span>
            <span class="frosted-pill">🌿 ${state.xp}</span>
          </div>
        </div>
        <div class="hero-bottom">
          <span class="hero-quote">"${esc(state.visionQuote)}"</span>
          <button type="button" id="openDashBtn" class="frosted-pill">📊 Dashboard</button>
        </div>
      </section>

      <section class="soft-card card-pad ${s(1)}">
        <div class="section-head">
          <div><h2>Habits</h2><p class="muted">${doneH} of ${totalH} done today</p></div>
          <div class="btn-group">
            <div class="dot-chain">${state.habits.map((h) => `<span class="chain-dot ${h.log[TODAY] ? 'done' : ''}"></span>`).join('')}</div>
            <button type="button" id="ideasBtn" class="btn-soft" style="min-height:36px;padding:0 12px;font-size:12px;">💡 Ideas</button>
            <button type="button" id="addHabitBtn" class="circle-icon-btn" aria-label="New habit">
              <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
            </button>
          </div>
        </div>

        <div class="cat-chips">
          ${['All', 'Health', 'Mind', 'Growth'].map((cat) => `<button type="button" class="cat-chip ${state.habitCat === cat ? 'active' : ''}" data-hcat="${cat}">${cat}</button>`).join('')}
        </div>

        <div class="habits-grid">
          ${vis.map((h) => {
            const p = PASTELS[h.pastel % PASTELS.length], done = !!h.log[TODAY], st = computeStreak(h);
            return `<button type="button" class="habit-tile ${done ? 'done' : ''}" data-hid="${h.id}"
              style="--tile-bg:${p.bg};--tile-border:${p.border};--tile-wave:${p.wave};">
              <div class="habit-wave" style="height:${done ? '68%' : '18%'};"><svg viewBox="0 0 200 16" preserveAspectRatio="none"><path d="M0 10 Q50 0 100 10 T200 10 L200 16 L0 16 Z" fill="${p.wave}"/></svg></div>
              ${flowerSvg(p.petal)}
              <div class="habit-tile-top">
                <span class="habit-status-circle">${done ? '<svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.8" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg>' : '<svg width="10" height="10" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>'}</span>
                <span class="habit-streak-chip">${st > 0 ? `🔥 ${st}d` : h.category}</span>
              </div>
              <div class="habit-tile-bottom"><p class="habit-tile-name">${esc(h.name)}</p><p class="habit-tile-sub">${done ? 'In bloom' : esc(h.sub)}</p></div>
            </button>`;
          }).join('')}
        </div>
      </section>

      <section class="soft-card card-pad ${s(2)}">
        <div class="section-head"><h2>Goals</h2><button type="button" id="addGoalBtn" class="btn-soft" style="min-height:36px;padding:0 12px;font-size:12px;">+ Goal</button></div>
        <div class="goal-list">
          ${state.goals.map((g) => {
            const pct = g.target ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
            return `<div class="goal-row">
              <div class="goal-left">${ringSvg(pct, 38, g.color, 4)}<div style="min-width:0"><p class="goal-title">${esc(g.title)}</p><p class="goal-sub">${g.current} / ${g.target} ${esc(g.unit)} · ${pct}%</p></div></div>
              <button type="button" class="goal-plus" data-ginc="${g.id}">+1</button>
            </div>`;
          }).join('')}
        </div>
      </section>

      <section class="countdown-card ${s(3)}" id="editCdBtn" role="button" tabindex="0">
        <div><p class="countdown-title">${esc(state.countdown.title)}</p><p class="countdown-date">${fmtDateNice(state.countdown.date)} ${fromKey(state.countdown.date).getFullYear()}</p></div>
        <div class="flip-row">${cdDays.split('').map((d) => `<span class="flip-tile">${d}</span>`).join('')}<span class="flip-unit">days</span></div>
      </section>
    `;

    c.querySelector('#openDashBtn').onclick = () => { activeTab = 'dashboard'; render(); };
    c.querySelector('#editNameBtn').onclick = openNameModal;
    c.querySelector('#addHabitBtn').onclick = openHabitModal;
    c.querySelector('#ideasBtn').onclick = openIdeasModal;
    c.querySelector('#addGoalBtn').onclick = openGoalModal;
    c.querySelector('#editCdBtn').onclick = openCountdownModal;
    c.querySelectorAll('[data-hcat]').forEach((b) => { b.onclick = () => { state.habitCat = b.dataset.hcat; saveState(); render(); }; });
    c.querySelectorAll('[data-hid]').forEach((btn) => {
      btn.onclick = (e) => {
        const h = state.habits.find((x) => x.id === btn.dataset.hid); if (!h) return;
        const was = !!h.log[TODAY]; h.log[TODAY] = !was;
        if (!was) { state.xp += 10; popXP(e.clientX, e.clientY, '+10 XP'); } else state.xp = Math.max(0, state.xp - 10);
        saveState(); render();
      };
    });
    c.querySelectorAll('[data-ginc]').forEach((b) => {
      b.onclick = (e) => {
        const g = state.goals.find((x) => x.id === b.dataset.ginc);
        if (g) { g.current = Math.min(g.target, g.current + 1); state.xp += 5; popXP(e.clientX, e.clientY, '+5 XP'); saveState(); render(); }
      };
    });
  }

  // 2. DASHBOARD — Interactive Scrubbable Graphics
  function renderDashboard(c, stg) {
    const s = (i) => (stg ? `stagger" style="--i:${i}` : '');
    const totalH = state.habits.length || 1;
    const doneH = state.habits.filter((h) => h.log[TODAY]).length;
    const dailyPct = Math.round((doneH / totalH) * 100);
    const week = Array.from({ length: 7 }, (_, i) => addDays(TODAY, i - 6));
    const weekLabels = week.map((d) => fromKey(d).toLocaleDateString(undefined, { weekday: 'short' }));
    const weekCounts = week.map((d) => state.habits.filter((h) => h.log[d]).length);
    const weekVals = weekCounts.map((cnt) => Math.round((cnt / totalH) * 100));
    const weeklyAvg = Math.round(weekVals.reduce((a, b) => a + b, 0) / 7);
    const last30 = Array.from({ length: 30 }, (_, i) => addDays(TODAY, i - 29));
    const consistencyPct = Math.round((last30.reduce((a, d) => a + state.habits.filter((h) => h.log[d]).length, 0) / (30 * totalH)) * 100);
    const streak = overallStreak();
    const milestones = [7, 14, 30, 60, 100];
    const nextMs = milestones.find((m) => m > streak) || 100;
    const msPct = Math.min(100, Math.round((streak / nextMs) * 100));
    const avgEnergy = Math.round(state.energy.reduce((a, b) => a + b, 0) / state.energy.length);
    const weeksCols = window.innerWidth >= 700 ? 28 : 16;
    const hmDays = weeksCols * 7;
    const chart = smoothAreaChartSvg(weekVals, weekLabels, weekCounts);

    c.innerHTML = `
      <section class="dash-hero ${s(0)}">
        <div>
          <p class="eyebrow" style="color:rgba(255,255,255,0.78);">Pro Analytics</p>
          <h1>Your Dashboard</h1>
          <p class="dash-hero-sub">${doneH} habits bloomed today · ${weeklyAvg}% weekly momentum</p>
        </div>
        <div class="btn-group">
          <span class="dash-badge">🔥 ${streak}d streak</span>
          <span class="dash-badge">🌿 ${state.xp} XP</span>
        </div>
      </section>

      <div class="kpi-rings-grid ${s(1)}">
        <div class="soft-card kpi-ring-card"><div class="ring-box">${ringSvg(dailyPct, 82, 'var(--accent)', 7)}<div class="ring-center">${dailyPct}%</div></div><span class="kpi-label">Daily Bloom</span><span class="kpi-sub">${doneH}/${totalH} habits</span></div>
        <div class="soft-card kpi-ring-card"><div class="ring-box">${ringSvg(weeklyAvg, 82, 'var(--accent-2)', 7)}<div class="ring-center">${weeklyAvg}%</div></div><span class="kpi-label">Weekly Rate</span><span class="kpi-sub">Last 7 days</span></div>
        <div class="soft-card kpi-ring-card"><div class="ring-box">${ringSvg(consistencyPct, 82, '#5e99c9', 7)}<div class="ring-center">${consistencyPct}%</div></div><span class="kpi-label">30-Day Score</span><span class="kpi-sub">Consistency</span></div>
        <div class="soft-card kpi-ring-card"><div class="ring-box">${ringSvg(msPct, 82, '#7e63b8', 7)}<div class="ring-center">${streak}d</div></div><span class="kpi-label">Streak Goal</span><span class="kpi-sub">Next: ${nextMs}d</span></div>
      </div>

      <section class="soft-card card-pad ${s(2)}">
        <div class="section-head">
          <div><p class="eyebrow">Tap or Drag to Scrub</p><h2>Weekly Completion Curve</h2></div>
          <span class="scrub-readout" id="scrubReadout">${weekLabels[6]} · ${weekVals[6]}% (${weekCounts[6]}/${totalH})</span>
        </div>
        <div class="chart-wrap">${chart.svg}</div>
      </section>

      <div class="bento-2 ${s(3)}">
        <section class="soft-card card-pad"><div class="section-head"><div><p class="eyebrow">Breakdown</p><h3>Habit Categories</h3></div></div>${donutCategorySvg()}</section>
        <section class="soft-card card-pad"><div class="section-head"><div><p class="eyebrow">Balance Radar</p><h3>5 Core Pillars</h3></div></div>${radarBalanceSvg()}</section>
      </div>

      <div class="bento-2 ${s(4)}">
        <section class="soft-card card-pad">
          <div class="section-head"><div><p class="eyebrow">Energy · Tap a day</p><h2 class="tabular">${avgEnergy}%</h2></div><span class="muted">Weekly avg</span></div>
          <div class="energy-bars">${['M','T','W','T','F','S','S'].map((lbl, i) => `<button type="button" class="e-col" data-eidx="${i}" title="${state.energy[i]}% energy"><span class="e-track"><span class="e-fill" style="height:${state.energy[i]}%;"></span></span><span class="e-label">${lbl}</span></button>`).join('')}</div>
        </section>
        <section class="soft-card card-pad" style="justify-content:center;">
          <div><p class="eyebrow">Streak Milestone</p><h2 class="tabular" style="margin-top:2px;">${streak} / ${nextMs} days</h2><p class="muted" style="margin-top:4px;">${nextMs - streak} days until your next badge.</p></div>
          <div class="milestone-track" style="margin-top:8px;"><div class="milestone-fill" style="width:${msPct}%;"></div></div>
          <div class="milestone-stops">${milestones.map((m) => `<span style="${streak >= m ? 'color:var(--accent);font-weight:700;' : ''}">${m}d</span>`).join('')}</div>
        </section>
      </div>

      <section class="soft-card card-pad ${s(5)}">
        <div class="section-head"><h2>Consistency Matrix, ${weeksCols} weeks</h2></div>
        <div class="heatmap-scroll"><div class="heatmap-matrix">${Array.from({ length: hmDays }, (_, i) => { const d = addDays(TODAY, i - (hmDays - 1)), cnt = state.habits.filter((h) => h.log[d]).length, r = cnt / totalH; return `<span class="hm-sq lvl-${r === 0 ? 0 : r < 0.34 ? 1 : r < 0.67 ? 2 : r < 1 ? 3 : 4}" title="${d}: ${cnt}/${totalH}"></span>`; }).join('')}</div></div>
      </section>
    `;

    // Interactive chart scrub (open-ui pointer tracking)
    const svg = c.querySelector('#trendSvg');
    const readout = c.querySelector('#scrubReadout');
    const guide = c.querySelector('#scrubGuide');
    const dot = c.querySelector('#scrubDot');
    if (svg && readout && guide && dot) {
      const selectAtClientX = (clientX) => {
        const rect = svg.getBoundingClientRect();
        const xSvg = ((clientX - rect.left) / rect.width) * chart.W;
        let best = chart.pts[0], bestDist = Infinity;
        for (const p of chart.pts) {
          const d = Math.abs(p.x - xSvg);
          if (d < bestDist) { bestDist = d; best = p; }
        }
        guide.setAttribute('x1', best.x);
        guide.setAttribute('x2', best.x);
        dot.setAttribute('cx', best.x);
        dot.setAttribute('cy', best.y);
        readout.textContent = `${best.lbl} · ${best.v}% (${best.cnt}/${totalH})`;
      };
      let scrubbing = false;
      svg.addEventListener('pointerdown', (e) => { scrubbing = true; selectAtClientX(e.clientX); });
      svg.addEventListener('pointermove', (e) => { if (scrubbing) selectAtClientX(e.clientX); });
      svg.addEventListener('pointerup', () => { scrubbing = false; });
      svg.addEventListener('pointercancel', () => { scrubbing = false; });
    }

    c.querySelectorAll('[data-eidx]').forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.eidx);
        state.energy[i] = state.energy[i] >= 95 ? 40 : Math.min(100, state.energy[i] + 15);
        saveState(); render();
      };
    });
  }

  // 3. TODAY — Swipe-to-Complete & Swipe-to-Delete with Undo
  function renderToday(c, stg) {
    const s = (i) => (stg ? `stagger" style="--i:${i}` : '');
    const week = Array.from({ length: 7 }, (_, i) => addDays(getMonday(selectedDate), i));
    const names = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const allTasks = state.tasks.filter((t) => t.date === selectedDate);
    const blocks = state.blocks.filter((b) => b.date === selectedDate).sort((a, b) => a.start - b.start);
    const slotNow = currentSlot();

    c.innerHTML = `
      <section class="soft-card card-pad ${s(0)}">
        <div class="section-head"><h2>Today</h2><span class="muted">${fmtDateNice(selectedDate)}</span></div>
        <div class="week-strip">${week.map((d, i) => `<button type="button" class="week-day-pill ${d === selectedDate ? 'selected' : ''}" data-dpick="${d}"><span class="wd-name">${names[i]}</span><span class="wd-num">${fromKey(d).getDate()}</span></button>`).join('')}</div>
      </section>
      <div class="plan-grid">
        <div class="stack">
          <section class="soft-card card-pad ${s(1)}">
            <div class="pomo-row">
              <div><p class="eyebrow">${timerMode === 'focus' ? 'Calm Focus' : 'Gentle Break'}</p><div id="pomoVal" class="pomo-num">${fmtTimer(timerSec)}</div></div>
              <div class="btn-group"><button type="button" id="pomoMode" class="btn-soft">${timerMode === 'focus' ? 'Break' : 'Focus'}</button><button type="button" id="pomoToggle" class="btn-primary">${timerId ? 'Pause' : 'Start'}</button></div>
            </div>
          </section>
          <section class="soft-card card-pad ${s(2)}">
            <div class="section-head">
              <div><h3>Tasks</h3><span class="swipe-hint">Swipe → done · Swipe ← delete</span></div>
              <span class="muted tabular">${allTasks.filter((t) => t.done).length}/${allTasks.length}</span>
            </div>
            <form id="taskForm" class="task-form"><input id="taskInp" type="text" required placeholder="What matters today?" class="input-base"/><select id="taskSlot" class="input-base"><option value="morning">Morning</option><option value="afternoon" ${slotNow === 'afternoon' ? 'selected' : ''}>Afternoon</option><option value="evening" ${slotNow === 'evening' ? 'selected' : ''}>Evening</option></select><button type="submit" class="btn-primary">Add</button></form>
            ${['morning', 'afternoon', 'evening'].map((slot) => {
              const items = allTasks.filter((t) => (t.slot || 'morning') === slot);
              return `<div class="stack-sm" style="margin-top:4px;"><div style="display:flex;align-items:center;gap:8px;"><span class="eyebrow">${slot}</span>${slot === slotNow && selectedDate === TODAY ? '<span class="now-badge">NOW</span>' : ''}</div>
              ${items.length ? items.map((t) => `
                <div class="swipe-wrap">
                  <div class="swipe-bg" aria-hidden="true">
                    <span class="swipe-bg-done">✓ Done</span>
                    <span class="swipe-bg-del">Delete ✕</span>
                  </div>
                  <div class="task-row" data-swipe-id="${t.id}">
                    <button type="button" data-ttog="${t.id}" class="check-circle ${t.done ? 'done' : ''}" aria-label="Toggle task">${t.done ? '✓' : ''}</button>
                    <span class="task-text ${t.done ? 'done' : ''}">${esc(t.text)}</span>
                    ${t.tag ? `<span class="tag-pill">${esc(t.tag)}</span>` : ''}
                    <button type="button" data-tdel="${t.id}" class="icon-x" aria-label="Delete task">×</button>
                  </div>
                </div>
              `).join('') : '<p class="muted" style="font-size:12px;">Open space</p>'}</div>`;
            }).join('')}
          </section>
          <section class="soft-card card-pad ${s(3)}">
            <div class="section-head"><h3>Daily Journal</h3><span id="noteHint" class="muted">Auto-saved</span></div>
            <textarea id="noteArea" rows="3" placeholder="Write freely..." class="input-base">${esc(state.notes[selectedDate] || '')}</textarea>
          </section>
        </div>
        <section class="soft-card card-pad ${s(2)}">
          <div class="section-head"><h3>Time Blocks</h3><button type="button" id="addBlkBtn" class="btn-primary">+ Block</button></div>
          <div>${HOURS.map((hr) => { const here = blocks.filter((b) => Math.floor(b.start) === hr); return `<div class="time-slot" data-slot="${hr}"><div class="time-label">${fmtHour(hr)}</div><div class="time-body">${here.map((b) => `<div class="block-card" data-blk="${b.id}"><div><div style="font-weight:600;${b.done ? 'text-decoration:line-through;opacity:0.6;' : ''}">${esc(b.title)}</div><div class="muted">${fmtRange(b.start, b.duration)}</div></div><button type="button" data-bdel="${b.id}" class="icon-x" aria-label="Delete block">×</button></div>`).join('')}</div></div>`; }).join('')}</div>
        </section>
      </div>
    `;

    bindSwipeTasks(c);
    c.querySelectorAll('[data-dpick]').forEach((b) => { b.onclick = () => { selectedDate = b.dataset.dpick; render(); }; });
    c.querySelector('#pomoToggle').onclick = () => { if (timerId) { clearInterval(timerId); timerId = null; } else timerId = setInterval(() => { if (timerSec > 0) { timerSec--; const el = document.getElementById('pomoVal'); if (el) el.textContent = fmtTimer(timerSec); } else { clearInterval(timerId); timerId = null; showToast('Focus session done!'); render(); } }, 1000); render(); };
    c.querySelector('#pomoMode').onclick = () => { clearInterval(timerId); timerId = null; timerMode = timerMode === 'focus' ? 'break' : 'focus'; timerSec = timerMode === 'focus' ? 25 * 60 : 5 * 60; render(); };
    c.querySelector('#taskForm').onsubmit = (e) => { e.preventDefault(); const text = c.querySelector('#taskInp').value.trim(); if (!text) return; state.tasks.push({ id: uid(), date: selectedDate, text, slot: c.querySelector('#taskSlot').value, tag: 'life', done: false }); saveState(); render(); showToast('Task added'); };
    c.querySelectorAll('[data-ttog]').forEach((b) => { b.onclick = () => { const t = state.tasks.find((x) => x.id === b.dataset.ttog); if (t) { t.done = !t.done; saveState(); render(); } }; });
    c.querySelectorAll('[data-tdel]').forEach((b) => { b.onclick = () => deleteTaskWithUndo(b.dataset.tdel); });
    c.querySelector('#noteArea').oninput = (e) => { state.notes[selectedDate] = e.target.value; saveState(); c.querySelector('#noteHint').textContent = 'Saved'; };
    c.querySelector('#addBlkBtn').onclick = () => openBlockModal(9);
    c.querySelectorAll('[data-slot]').forEach((sl) => { sl.onclick = (e) => { if (!e.target.closest('[data-blk]')) openBlockModal(Number(sl.dataset.slot)); }; });
    c.querySelectorAll('[data-bdel]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); state.blocks = state.blocks.filter((x) => x.id !== b.dataset.bdel); saveState(); render(); showToast('Block removed'); }; });
  }

  // 4. CALENDAR
  function renderCalendar(c, stg) {
    const s = (i) => (stg ? `stagger" style="--i:${i}` : '');
    const y = calendarMonth.getFullYear(), m = calendarMonth.getMonth(), first = new Date(y, m, 1), off = (first.getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate();
    const cells = [...Array(off).fill(null), ...Array.from({ length: dim }, (_, i) => toKey(new Date(y, m, i + 1)))];
    c.innerHTML = `
      <section class="soft-card card-pad ${s(0)}">
        <div class="section-head"><h2>${first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2><div class="btn-group"><button type="button" id="prevMo" class="btn-soft">Prev</button><button type="button" id="nextMo" class="btn-soft">Next</button></div></div>
        <div class="cal-weekdays">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d) => `<div>${d}</div>`).join('')}</div>
        <div class="cal-days">${cells.map((k) => k ? `<button type="button" class="cal-day ${k === selectedDate ? 'selected' : ''}" data-cday="${k}" style="${k === TODAY && k !== selectedDate ? 'border-color:var(--accent);' : ''}"><span class="tabular" style="font-size:12.5px;font-weight:${k === TODAY ? '700' : '500'};">${fromKey(k).getDate()}</span><span class="dot-row">${state.habits.some((h) => h.log[k]) ? '<span class="mini-dot" style="background:var(--accent);"></span>' : ''}${state.tasks.some((t) => t.date === k) ? '<span class="mini-dot" style="background:var(--accent-2);"></span>' : ''}</span></button>` : '<div></div>').join('')}</div>
      </section>
      <section class="soft-card card-pad ${s(1)}">
        <div class="section-head"><h3>${fmtDateNice(selectedDate)}</h3><button type="button" id="openDayBtn" class="btn-primary">Open Today</button></div>
        <p class="muted">${state.tasks.filter((t) => t.date === selectedDate).length} tasks · ${state.blocks.filter((b) => b.date === selectedDate).length} blocks · ${state.habits.filter((h) => h.log[selectedDate]).length}/${state.habits.length} habits</p>
      </section>
    `;
    c.querySelector('#prevMo').onclick = () => { calendarMonth = new Date(y, m - 1, 1); render(); };
    c.querySelector('#nextMo').onclick = () => { calendarMonth = new Date(y, m + 1, 1); render(); };
    c.querySelectorAll('[data-cday]').forEach((b) => { b.onclick = () => { selectedDate = b.dataset.cday; render(); }; });
    c.querySelector('#openDayBtn').onclick = () => { activeTab = 'today'; render(); };
  }

  // 5. SETTINGS — Colors ONLY (no themes) + Pro Graphics + Style + Backup
  function renderSettings(c, stg) {
    const s = (i) => (stg ? `stagger" style="--i:${i}` : '');
    const gfx = settings.graphics;
    c.innerHTML = `
      <section class="soft-card card-pad ${s(0)}">
        <div class="section-head"><h2>Accent Colors</h2><span class="muted">Colors only</span></div>
        <div class="color-grid">
          ${COLOR_PRESETS.map((p) => `<button type="button" class="color-swatch-btn ${settings.primary.toLowerCase() === p.primary.toLowerCase() ? 'active' : ''}" data-cpre="${p.primary}" data-csec="${p.secondary}"><span class="color-orb" style="background:linear-gradient(135deg,${p.primary} 55%,${p.secondary});"></span><span>${p.name}</span></button>`).join('')}
        </div>
        <div class="custom-color-row">
          <div><div style="font-size:13px;font-weight:600;">Custom Color</div><div class="muted">Pick any primary & secondary shade</div></div>
          <div class="btn-group">
            <input type="color" id="custPrimary" class="color-picker-input" value="${settings.primary}" aria-label="Primary color"/>
            <input type="color" id="custSecondary" class="color-picker-input" value="${settings.secondary}" aria-label="Secondary color"/>
          </div>
        </div>
      </section>

      <section class="soft-card card-pad ${s(1)}">
        <div class="section-head"><h2>Dashboard Graphics</h2><span class="muted">Pro visual controls</span></div>
        <div class="toggle-list">
          ${[['smooth','Smooth Curves'],['grid','Chart Gridlines'],['glow','Glow Accents'],['animate','Draw Animations'],['labels','Point Value Labels']].map(([k, lbl]) => `<button type="button" class="toggle-row ${gfx[k] ? 'on' : ''}" data-gfx="${k}"><span>${lbl}</span><span class="toggle-switch" aria-hidden="true"></span></button>`).join('')}
        </div>
      </section>

      <section class="soft-card card-pad ${s(2)}">
        <div class="section-head"><h2>Typography & Layout</h2></div>
        <div class="option-group"><span class="eyebrow">Heading Font</span><div class="option-pills">${[['serif','Editorial Serif'],['sans','Clean Sans'],['rounded','Warm Rounded']].map(([id, lbl]) => `<button type="button" class="opt-pill ${settings.font === id ? 'active' : ''}" data-font="${id}">${lbl}</button>`).join('')}</div></div>
        <div class="option-group"><span class="eyebrow">Card Shape</span><div class="option-pills">${[['cozy','Cozy & Round'],['compact','Crisp & Compact']].map(([id, lbl]) => `<button type="button" class="opt-pill ${settings.density === id ? 'active' : ''}" data-dens="${id}">${lbl}</button>`).join('')}</div></div>
      </section>

      <section class="soft-card card-pad ${s(3)}">
        <div class="section-head"><h3>Profile & Data</h3><button type="button" id="editProfBtn" class="btn-soft">Edit Name</button></div>
        <p class="muted">All habits, tasks, colors, and dashboard settings stay stored locally on your device.</p>
        <div class="btn-group">
          <button type="button" id="exportBtn" class="btn-soft">Export JSON</button>
          <label class="btn-soft" style="display:inline-flex;align-items:center;cursor:pointer;">Import JSON<input id="importInp" type="file" accept="application/json" class="hidden"/></label>
          <button type="button" id="resetBtn" class="btn-soft" style="color:var(--danger);">Reset Demo</button>
        </div>
      </section>
    `;

    c.querySelectorAll('[data-cpre]').forEach((b) => { b.onclick = () => { settings.primary = b.dataset.cpre; settings.secondary = b.dataset.csec; applySettings(); render(); showToast('Color updated'); }; });
    c.querySelector('#custPrimary').oninput = (e) => { settings.primary = e.target.value; applySettings(); };
    c.querySelector('#custSecondary').oninput = (e) => { settings.secondary = e.target.value; applySettings(); };
    c.querySelectorAll('[data-gfx]').forEach((b) => { b.onclick = () => { const k = b.dataset.gfx; settings.graphics[k] = !settings.graphics[k]; applySettings(); render(); }; });
    c.querySelectorAll('[data-font]').forEach((b) => { b.onclick = () => { settings.font = b.dataset.font; applySettings(); render(); }; });
    c.querySelectorAll('[data-dens]').forEach((b) => { b.onclick = () => { settings.density = b.dataset.dens; applySettings(); render(); }; });
    c.querySelector('#editProfBtn').onclick = openNameModal;
    c.querySelector('#exportBtn').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })); a.download = `dayflow-backup-${TODAY}.json`; a.click(); showToast('Backup exported'); };
    c.querySelector('#importInp').onchange = (e) => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (Array.isArray(d.habits)) { state = d; saveState(); render(); showToast('Imported'); } } catch { showToast('Invalid JSON'); } }; r.readAsText(f); };
    c.querySelector('#resetBtn').onclick = () => { state = seed(); selectedDate = TODAY; saveState(); render(); showToast('Demo restored'); };
  }

  // Modals
  function openIdeasModal() {
    openModal(`<div class="section-head"><h3>Library of Ideas</h3><button type="button" id="closeM" class="icon-x" aria-label="Close">✕</button></div><p class="muted">Tap any habit to add it to your garden.</p><div class="stack-sm" style="max-height:55vh;overflow-y:auto;">${IDEAS_LIBRARY.map((it, i) => `<button type="button" class="qa-item" data-idea="${i}"><span>➕</span><div><div>${esc(it.name)}</div><div class="muted">${esc(it.sub)} · ${it.category}</div></div></button>`).join('')}</div>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelectorAll('[data-idea]').forEach((b) => { b.onclick = () => { const it = IDEAS_LIBRARY[Number(b.dataset.idea)]; state.habits.push({ id: uid(), name: it.name, sub: it.sub, category: it.category, pastel: it.pastel, log: {} }); saveState(); closeModal(); activeTab = 'home'; render(); showToast(`Added "${it.name}"`); }; });
    });
  }
  function openQuickAdd() {
    openModal(`<div class="section-head"><h3>Quick Add</h3><button type="button" id="closeM" class="icon-x" aria-label="Close">✕</button></div><div class="stack-sm"><button type="button" class="qa-item" id="qaH"><span>🌿</span><span>New Habit</span></button><button type="button" class="qa-item" id="qaT"><span>✓</span><span>New Task for Today</span></button><button type="button" class="qa-item" id="qaB"><span>◷</span><span>Schedule Time Block</span></button><button type="button" class="qa-item" id="qaG"><span>◎</span><span>New Goal</span></button><button type="button" class="qa-item" id="qaS"><span>🎨</span><span>Colors & Graphics</span></button></div>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelector('#qaH').onclick = openHabitModal;
      m.querySelector('#qaT').onclick = () => { closeModal(); activeTab = 'today'; render(); };
      m.querySelector('#qaB').onclick = () => openBlockModal(10);
      m.querySelector('#qaG').onclick = openGoalModal;
      m.querySelector('#qaS').onclick = () => { closeModal(); activeTab = 'settings'; render(); };
    });
  }
  function openHabitModal() {
    openModal(`<div class="section-head"><h3>New Habit</h3><button type="button" id="closeM" class="icon-x" aria-label="Close">✕</button></div><form id="hForm" class="stack-sm"><div><label class="field-label">Name</label><input id="hName" required placeholder="e.g. Meditate 10 min" class="input-base"/></div><div class="form-row-2"><div><label class="field-label">Subtitle</label><input id="hSub" placeholder="Daily" class="input-base"/></div><div><label class="field-label">Category</label><select id="hCat" class="input-base"><option>Health</option><option>Mind</option><option>Growth</option></select></div></div><div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Create</button></div></div></form>`, (m) => {
      m.querySelector('#hName').focus(); m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#hForm').onsubmit = (e) => { e.preventDefault(); state.habits.push({ id: uid(), name: m.querySelector('#hName').value.trim(), sub: m.querySelector('#hSub').value.trim() || 'Daily', category: m.querySelector('#hCat').value, pastel: state.habits.length % PASTELS.length, log: {} }); saveState(); closeModal(); activeTab = 'home'; render(); showToast('Habit planted'); };
    });
  }
  function openBlockModal(hr) {
    openModal(`<div class="section-head"><h3>Time Block</h3><button type="button" id="closeM" class="icon-x" aria-label="Close">✕</button></div><form id="bForm" class="stack-sm"><div><label class="field-label">Title</label><input id="bTitle" required placeholder="e.g. Deep work" class="input-base"/></div><div class="form-row-2"><div><label class="field-label">Start</label><select id="bStart" class="input-base">${HOURS.flatMap((h) => [h, h + 0.5]).map((t) => `<option value="${t}" ${t === hr ? 'selected' : ''}>${Math.floor(t) % 12 || 12}:${t % 1 ? '30' : '00'} ${t >= 12 ? 'PM' : 'AM'}</option>`).join('')}</select></div><div><label class="field-label">Duration</label><select id="bDur" class="input-base">${[0.5,1,1.5,2,3].map((d) => `<option value="${d}" ${d === 1 ? 'selected' : ''}>${d} hr</option>`).join('')}</select></div></div><div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Save</button></div></div></form>`, (m) => {
      m.querySelector('#bTitle').focus(); m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#bForm').onsubmit = (e) => { e.preventDefault(); state.blocks.push({ id: uid(), date: selectedDate, title: m.querySelector('#bTitle').value.trim(), start: Number(m.querySelector('#bStart').value), duration: Number(m.querySelector('#bDur').value), done: false }); saveState(); closeModal(); activeTab = 'today'; render(); showToast('Scheduled'); };
    });
  }
  function openGoalModal() {
    openModal(`<div class="section-head"><h3>New Goal</h3><button type="button" id="closeM" class="icon-x" aria-label="Close">✕</button></div><form id="gForm" class="stack-sm"><div><label class="field-label">Title</label><input id="gTitle" required placeholder="e.g. Read 12 books" class="input-base"/></div><div class="form-row-2"><div><label class="field-label">Target</label><input id="gTarget" type="number" min="1" value="12" class="input-base"/></div><div><label class="field-label">Unit</label><input id="gUnit" value="books" class="input-base"/></div></div><div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Add</button></div></div></form>`, (m) => {
      m.querySelector('#gTitle').focus(); m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#gForm').onsubmit = (e) => { e.preventDefault(); const cols = ['#2f8566','#c0627e','#3c8bc4','#c98845','#7e63b8']; state.goals.push({ id: uid(), title: m.querySelector('#gTitle').value.trim(), current: 0, target: Number(m.querySelector('#gTarget').value) || 10, unit: m.querySelector('#gUnit').value.trim() || 'steps', color: cols[state.goals.length % cols.length] }); saveState(); closeModal(); render(); showToast('Goal added'); };
    });
  }
  function openCountdownModal() {
    openModal(`<div class="section-head"><h3>Edit Countdown</h3><button type="button" id="closeM" class="icon-x" aria-label="Close">✕</button></div><form id="cdForm" class="stack-sm"><div><label class="field-label">Event</label><input id="cdTitle" required value="${esc(state.countdown.title)}" class="input-base"/></div><div><label class="field-label">Date</label><input id="cdDate" type="date" required value="${state.countdown.date}" class="input-base"/></div><div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Save</button></div></div></form>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#cdForm').onsubmit = (e) => { e.preventDefault(); state.countdown = { title: m.querySelector('#cdTitle').value.trim(), date: m.querySelector('#cdDate').value }; saveState(); closeModal(); render(); showToast('Countdown updated'); };
    });
  }
  function openNameModal() {
    openModal(`<div class="section-head"><h3>Your Profile</h3><button type="button" id="closeM" class="icon-x" aria-label="Close">✕</button></div><form id="nForm" class="stack-sm"><div><label class="field-label">Name</label><input id="nInp" required value="${esc(state.userName)}" class="input-base"/></div><div><label class="field-label">Vision Quote</label><input id="qInp" value="${esc(state.visionQuote)}" class="input-base"/></div><div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Save</button></div></div></form>`, (m) => {
      m.querySelector('#nInp').focus(); m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#nForm').onsubmit = (e) => { e.preventDefault(); state.userName = m.querySelector('#nInp').value.trim() || 'Friend'; state.visionQuote = m.querySelector('#qInp').value.trim() || 'Build calmly, live fully.'; saveState(); closeModal(); render(); };
    });
  }

  document.querySelectorAll('.tab-btn').forEach((b) => { b.onclick = () => { activeTab = b.dataset.tab; render(true); }; });
  document.getElementById('railLogoBtn').onclick = () => { activeTab = 'home'; render(true); };
  document.getElementById('railAddBtn').onclick = openQuickAdd;
  document.getElementById('fabBtn').onclick = openQuickAdd;

  render(true);
})();
