(function () {
  const STORAGE_KEY = 'dayflow_original_v1';
  const THEME_KEY = 'dayflow_palette';

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  const THEMES = [
    { id: 'sage',       name: 'Sage Meadow',     bar: 'linear-gradient(90deg, #2f6351, #95c3ad, #d4914b)', meta: '#f5f6f1' },
    { id: 'ocean',      name: 'Midnight Ocean',  bar: 'linear-gradient(90deg, #0b1922, #1f5469, #67d0e0)', meta: '#0c1b24' },
    { id: 'terracotta', name: 'Warm Terracotta', bar: 'linear-gradient(90deg, #b85c42, #dfa891, #f3c474)', meta: '#f8f3ee' },
    { id: 'blush',      name: 'Soft Blush',      bar: 'linear-gradient(90deg, #b85d79, #e3a7bb, #f2927a)', meta: '#faf6f4' },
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
    { name: 'Morning sunlight', sub: '10 min outside', category: 'Health', pastel: 2 },
    { name: 'Vitamin D + water', sub: 'After breakfast', category: 'Health', pastel: 0 },
    { name: 'Stretch & posture', sub: '15 min flow', category: 'Health', pastel: 1 },
    { name: 'No-spend day', sub: 'Mindful wallet', category: 'Money', pastel: 5 },
    { name: 'Track expenses', sub: '2 min log', category: 'Money', pastel: 4 },
    { name: 'Learn 1 skill', sub: '25 min focus', category: 'Mind', pastel: 3 },
    { name: 'Gratitude list', sub: '3 quiet lines', category: 'Mind', pastel: 0 },
    { name: 'Digital sunset', sub: 'Screens off 10:30', category: 'Mind', pastel: 1 },
  ];

  const LIFE_AREAS = [
    { key: 'health',   label: 'Health',   color: '#4f8f73' },
    { key: 'mind',     label: 'Mind',     color: '#8e71bd' },
    { key: 'money',    label: 'Money',    color: '#c98845' },
    { key: 'travel',   label: 'Travel',   color: '#5e99c9' },
    { key: 'creative', label: 'Creative', color: '#c06b82' },
  ];

  const HOURS = Array.from({ length: 18 }, (_, i) => i + 6);

  function applyTheme(id) {
    const valid = THEMES.some((t) => t.id === id) ? id : 'sage';
    document.documentElement.setAttribute('data-theme', valid);
    const meta = document.getElementById('themeColorMeta');
    const info = THEMES.find((t) => t.id === valid);
    if (meta && info) meta.setAttribute('content', info.meta);
    localStorage.setItem(THEME_KEY, valid);
  }
  applyTheme(localStorage.getItem(THEME_KEY) || 'sage');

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
      energy: [68, 74, 80, 62, 76, 84, 72], // Mon-Sun %
      balance: { health: 82, mind: 74, money: 68, travel: 58, creative: 76 },
      habits: [
        { id: 'h1', name: 'Drink water',      sub: '8 glasses',   category: 'Health', pastel: 1, log: l1 },
        { id: 'h2', name: 'Morning walk',     sub: '30 minutes',  category: 'Health', pastel: 0, log: l2 },
        { id: 'h3', name: 'Read 20 pages',    sub: 'Calm focus',  category: 'Mind',   pastel: 3, log: l3 },
        { id: 'h4', name: 'Save / no-spend',  sub: 'Daily check', category: 'Money',  pastel: 2, log: l4 },
        { id: 'h5', name: 'Call family',      sub: 'Check in',    category: 'Mind',   pastel: 4, log: l5 },
        { id: 'h6', name: 'Journal 3 lines',  sub: 'Evening',     category: 'Mind',   pastel: 5, log: l6 },
      ],
      goals: [
        { id: 'g1', title: 'Meditate 100 times',     current: 42, target: 100, unit: 'sessions', color: '#4f8f73' },
        { id: 'g2', title: 'Launch my personal app', current: 4,  target: 5,   unit: 'milestones', color: '#c06b82' },
        { id: 'g3', title: 'Save ₹50,000 goal',      current: 31, target: 50,  unit: 'k INR',    color: '#c98845' },
      ],
      moneyGoal: 50000,
      transactions: [
        { id: uid(), type: 'save',    label: 'Weekly savings transfer', amount: 4500, date: TODAY },
        { id: uid(), type: 'expense', label: 'Coffee & groceries',      amount: 640,  date: TODAY },
        { id: uid(), type: 'save',    label: 'Side project payout',     amount: 8000, date: addDays(TODAY, -3) },
      ],
      tasks: [
        { id: uid(), date: TODAY, text: 'Morning sunlight & hydration',     slot: 'morning',   tag: 'health',   time: '07:30', done: true },
        { id: uid(), date: TODAY, text: 'Deep work on personal project',    slot: 'morning',   tag: 'work',     time: '10:00', done: true },
        { id: uid(), date: TODAY, text: 'Review week goals & budget log',   slot: 'afternoon', tag: 'money',    time: '14:00', done: false },
        { id: uid(), date: TODAY, text: 'Walk & stretch break',             slot: 'afternoon', tag: 'health',   time: '17:30', done: false },
        { id: uid(), date: TODAY, text: 'Read 20 pages & evening journal',  slot: 'evening',   tag: 'mind',     time: '21:15', done: false },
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
    const s = seed(); localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); return s;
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

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg; el.classList.remove('hidden');
    clearTimeout(showToast._t); showToast._t = setTimeout(() => el.classList.add('hidden'), 2000);
  }
  function popXP(x, y, txt = '+10 XP') {
    const el = document.createElement('div');
    el.className = 'xp-pop'; el.textContent = txt;
    el.style.left = `${x || window.innerWidth / 2}px`; el.style.top = `${y || 240}px`;
    document.body.appendChild(el); setTimeout(() => el.remove(), 900);
  }

  function ringSvg(pct, size = 38, color = 'var(--accent)') {
    const r = (size - 6) / 2, circ = 2 * Math.PI * r, off = circ * (1 - Math.min(1, pct / 100));
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg);flex-shrink:0;"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--border)" stroke-width="3.5"/><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${off}"/></svg>`;
  }

  function polarBalanceSvg() {
    const cx = 80, cy = 80, maxR = 64;
    const step = (2 * Math.PI) / LIFE_AREAS.length;
    const slices = LIFE_AREAS.map((a, i) => {
      const val = Math.max(15, Math.min(100, state.balance[a.key] || 60));
      const r = (val / 100) * maxR;
      const a0 = i * step - Math.PI / 2, a1 = a0 + step - 0.04;
      const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
      const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      return `<path d="M${cx},${cy} L${x0},${y0} A${r},${r} 0 0,1 ${x1},${y1} Z" fill="${a.color}" opacity="0.82"/>`;
    }).join('');
    return `<svg width="160" height="160" viewBox="0 0 160 160" role="img" aria-label="Life balance chart">
      <circle cx="80" cy="80" r="64" fill="none" stroke="var(--border)" stroke-dasharray="3 3"/>
      <circle cx="80" cy="80" r="42" fill="none" stroke="var(--border)" stroke-dasharray="3 3"/>
      ${slices}
      <circle cx="80" cy="80" r="14" fill="var(--surface)"/>
    </svg>`;
  }

  function flowerSvg(color) {
    return `<svg class="habit-flower" viewBox="0 0 40 40" fill="none">
      <path d="M20 38V20" stroke="#4f7c60" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M20 30c-5-.5-8-3.5-8-7.5 4 .5 8 3 8 7.5z" fill="#6ca380"/>
      <circle cx="20" cy="11" r="5" fill="${color}" opacity="0.9"/>
      <circle cx="13" cy="16" r="5" fill="${color}" opacity="0.82"/>
      <circle cx="27" cy="16" r="5" fill="${color}" opacity="0.82"/>
      <circle cx="15.5" cy="23" r="4.8" fill="${color}" opacity="0.82"/>
      <circle cx="24.5" cy="23" r="4.8" fill="${color}" opacity="0.82"/>
      <circle cx="20" cy="17" r="4.2" fill="#fde68a"/>
    </svg>`;
  }

  function heroArtSvg(doneCount) {
    const flowers = Array.from({ length: Math.min(doneCount, 8) }, (_, i) => {
      const xs = [26, 76, 134, 192, 256, 322, 384, 442];
      const cols = ['#e8a4b2', '#f5d27a', '#95c9b3', '#ebb585', '#bba6de', '#e8a4b2', '#f5d27a', '#8ec4e8'];
      const x = xs[i], y = 132 + (i % 2) * 8;
      return `<g transform="translate(${x},${y})"><line x1="0" y1="0" x2="0" y2="26" stroke="#4d7f62" stroke-width="2"/><circle cx="0" cy="-2" r="5.5" fill="${cols[i]}"/><circle cx="0" cy="-2" r="2" fill="#fff"/></g>`;
    }).join('');
    return `<svg class="hero-art" viewBox="0 0 500 180" preserveAspectRatio="xMidYMax slice">
      <circle cx="430" cy="48" r="26" fill="var(--hero-sun)" opacity="0.88"/>
      <path d="M0 128 Q110 92 230 124 T500 112 L500 180 L0 180 Z" fill="var(--hero-hill-1)"/>
      <path d="M0 146 Q150 118 300 146 T500 132 L500 180 L0 180 Z" fill="var(--hero-hill-2)"/>
      ${flowers}
    </svg>`;
  }

  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalCard = document.getElementById('modalCard');
  function openModal(html, onMount) {
    modalCard.innerHTML = `<div class="sheet-handle"></div>${html}`;
    modalBackdrop.classList.remove('hidden'); if (onMount) onMount(modalCard);
  }
  function closeModal() { modalBackdrop.classList.add('hidden'); modalCard.innerHTML = ''; }
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) { e.preventDefault(); e.stopPropagation(); closeModal(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modalBackdrop.classList.contains('hidden')) closeModal(); });

  let lastTab = null;
  function updateNav() {
    document.querySelectorAll('.tab-btn').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === activeTab ? 'true' : 'false'));
  }

  function render() {
    const keepScroll = lastTab === activeTab;
    const prevY = window.scrollY;
    lastTab = activeTab;
    updateNav();
    const main = document.getElementById('mainContent');
    if (activeTab === 'home') renderHome(main);
    else if (activeTab === 'today') renderToday(main);
    else if (activeTab === 'calendar') renderCalendar(main);
    else renderGoalsMoney(main);
    if (keepScroll) {
      window.scrollTo({ top: prevY, behavior: 'instant' });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  // 1. HOME — Original blend of Reel 1 (Botanical Calm) + Reel 2 (Bento Energy/Balance/Letter)
  function renderHome(c) {
    const doneH = state.habits.filter((h) => h.log[TODAY]).length;
    const totalH = state.habits.length;
    const visibleHabits = state.habitCat === 'All' ? state.habits : state.habits.filter((h) => h.category === state.habitCat);
    const cdDays = String(daysUntil(state.countdown.date)).padStart(2, '0');
    const avgEnergy = Math.round(state.energy.reduce((a, b) => a + b, 0) / state.energy.length);
    const weeksCols = window.innerWidth >= 700 ? 28 : 16;
    const hmDays = weeksCols * 7;

    c.innerHTML = `
      <!-- Scenic Meadow Hero Banner -->
      <section class="hero-banner">
        ${heroArtSvg(doneH)}
        <div class="hero-top">
          <div>
            <h1 class="hero-greeting" id="editNameBtn" title="Tap to edit name">${greeting()}, ${esc(state.userName)}</h1>
            <p class="hero-sub">${fmtDateNice(TODAY)} · ${doneH} of ${totalH} in bloom</p>
          </div>
          <div class="hero-pills">
            <span class="frosted-pill" title="Active streak">🔥 ${overallStreak()}</span>
            <span class="frosted-pill" title="Total XP">🌿 ${state.xp}</span>
          </div>
        </div>
        <div class="hero-bottom">
          <span class="hero-quote">"${esc(state.visionQuote)}"</span>
          <button type="button" id="themeBtnHero" class="hero-palette-btn" title="Switch theme" aria-label="Switch color theme">🎨</button>
        </div>
      </section>

      <!-- Habits Card with Category Filter + Ideas Library -->
      <section class="soft-card card-pad">
        <div class="section-head">
          <div>
            <h2>Habits</h2>
            <p class="muted">${doneH} of ${totalH} done today</p>
          </div>
          <div class="btn-group">
            <div class="dot-chain" aria-hidden="true">${state.habits.map((h) => `<span class="chain-dot ${h.log[TODAY] ? 'done' : ''}"></span>`).join('')}</div>
            <button type="button" id="ideasBtn" class="btn-soft" style="min-height:34px;padding:0 11px;font-size:12px;">💡 Ideas</button>
            <button type="button" id="addHabitBtn" class="circle-icon-btn" aria-label="New habit">
              <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
            </button>
          </div>
        </div>

        <div class="cat-chips">
          ${['All', 'Health', 'Mind', 'Money'].map((cat) => `<button type="button" class="cat-chip ${state.habitCat === cat ? 'active' : ''}" data-hcat="${cat}">${cat}</button>`).join('')}
        </div>

        <div class="habits-grid">
          ${visibleHabits.map((h) => {
            const p = PASTELS[h.pastel % PASTELS.length], done = !!h.log[TODAY], st = computeStreak(h);
            return `
              <button type="button" class="habit-tile ${done ? 'done' : ''}" data-hid="${h.id}"
                style="--tile-bg:${p.bg};--tile-border:${p.border};--tile-wave:${p.wave};">
                <div class="habit-wave" style="height:${done ? '68%' : '18%'};">
                  <svg viewBox="0 0 200 16" preserveAspectRatio="none"><path d="M0 10 Q50 0 100 10 T200 10 L200 16 L0 16 Z" fill="${p.wave}"/></svg>
                </div>
                ${flowerSvg(p.petal)}
                <div class="habit-tile-top">
                  <span class="habit-status-circle">${done ? '<svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.8" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg>' : '<svg width="10" height="10" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>'}</span>
                  <span class="habit-streak-chip">${st > 0 ? `🔥 ${st}d` : h.category}</span>
                </div>
                <div class="habit-tile-bottom">
                  <p class="habit-tile-name">${esc(h.name)}</p>
                  <p class="habit-tile-sub">${done ? 'In bloom' : esc(h.sub)}</p>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </section>

      <!-- Bento Row: Energy (Reel 2) + Life Balance Polar Chart (Reel 2) -->
      <div class="bento-2">
        <section class="soft-card card-pad">
          <div class="section-head">
            <div>
              <p class="eyebrow">Energy · This week</p>
              <h2 class="tabular">${avgEnergy}%</h2>
            </div>
            <span class="muted">Tap a day</span>
          </div>
          <div class="energy-bars">
            ${['M','T','W','T','F','S','S'].map((lbl, i) => `
              <button type="button" class="e-col" data-energy-idx="${i}" title="${state.energy[i]}% energy">
                <span class="e-track"><span class="e-fill" style="height:${state.energy[i]}%;"></span></span>
                <span class="e-label">${lbl}</span>
              </button>
            `).join('')}
          </div>
        </section>

        <section class="soft-card card-pad">
          <div class="section-head">
            <div>
              <p class="eyebrow">Life Balance</p>
              <h3>5 Core Pillars</h3>
            </div>
          </div>
          <div class="balance-wrap">
            ${polarBalanceSvg()}
            <div class="balance-legend">
              ${LIFE_AREAS.map((a) => `
                <div class="bal-item">
                  <span class="bal-left"><span class="bal-dot" style="background:${a.color};"></span>${a.label}</span>
                  <strong class="tabular">${state.balance[a.key]}%</strong>
                </div>
              `).join('')}
            </div>
          </div>
        </section>
      </div>

      <!-- Consistency Heatmap -->
      <section class="soft-card card-pad">
        <div class="section-head"><h2>Consistency, last ${weeksCols} weeks</h2></div>
        <div class="heatmap-scroll">
          <div class="heatmap-matrix">
            ${Array.from({ length: hmDays }, (_, i) => {
              const d = addDays(TODAY, i - (hmDays - 1));
              const cnt = state.habits.filter((h) => h.log[d]).length;
              const r = totalH ? cnt / totalH : 0;
              const lvl = r === 0 ? 0 : r < 0.34 ? 1 : r < 0.67 ? 2 : r < 1 ? 3 : 4;
              return `<span class="hm-sq lvl-${lvl}" title="${d}: ${cnt}/${totalH}"></span>`;
            }).join('')}
          </div>
        </div>
      </section>

      <!-- Goals with Circular Rings -->
      <section class="soft-card card-pad">
        <div class="section-head">
          <h2>Goals</h2>
          <button type="button" id="seeGoalsBtn" class="link-btn">See all</button>
        </div>
        <div class="goal-list">
          ${state.goals.slice(0, 3).map((g) => {
            const pct = g.target ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
            return `
              <div class="goal-row">
                <div class="goal-left">
                  ${ringSvg(pct, 36, g.color)}
                  <div style="min-width:0"><p class="goal-title">${esc(g.title)}</p><p class="goal-sub">${g.current} / ${g.target} ${esc(g.unit)} · ${pct}%</p></div>
                </div>
                <button type="button" class="goal-plus" data-ginc="${g.id}">+1</button>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- Countdown Flip-Clock Card -->
      <section class="countdown-card" id="editCdBtn" role="button" tabindex="0">
        <div>
          <p class="countdown-title">${esc(state.countdown.title)}</p>
          <p class="countdown-date">${fmtDateNice(state.countdown.date)} ${fromKey(state.countdown.date).getFullYear()}</p>
        </div>
        <div class="flip-row">
          ${cdDays.split('').map((d) => `<span class="flip-tile">${d}</span>`).join('')}
          <span class="flip-unit">days</span>
        </div>
      </section>

      <!-- Weekly Motivational Letter (Reel 2) -->
      <section class="soft-card card-pad">
        <p class="eyebrow">Weekly Letter</p>
        <p class="letter-body">You've kept a <strong>${overallStreak()}-day streak</strong> alive and bloomed <strong>${doneH} habits</strong> today. Small, quiet progress beats perfection every time — keep protecting your mornings and your peace.</p>
        <p class="letter-sign">— Dayflow</p>
      </section>

      <!-- Polaroid Vision Board (2x2 mobile, 4-col desktop, zero clipping) -->
      <section class="soft-card card-pad">
        <div class="section-head"><h2>Vision board</h2></div>
        <div class="vision-board">
          <div class="polaroid p1"><div class="polaroid-img" style="background:#f9e6d8;">☕</div><span class="polaroid-cap">Slow mornings</span></div>
          <div class="polaroid p2"><div class="polaroid-img" style="background:#dcebf7;">🌊</div><span class="polaroid-cap">Rest & travel</span></div>
          <div class="polaroid p3"><div class="polaroid-img" style="background:#e3f1e7;">🌿</div><span class="polaroid-cap">Stay grounded</span></div>
          <div class="polaroid p4"><div class="polaroid-img" style="background:#f2e4ec;">✨</div><span class="polaroid-cap">Build calmly</span></div>
        </div>
      </section>
    `;

    c.querySelector('#themeBtnHero').onclick = openThemeModal;
    c.querySelector('#editNameBtn').onclick = openNameModal;
    c.querySelector('#addHabitBtn').onclick = openHabitModal;
    c.querySelector('#ideasBtn').onclick = openIdeasModal;
    c.querySelector('#seeGoalsBtn').onclick = () => { activeTab = 'goals'; render(); };
    c.querySelector('#editCdBtn').onclick = openCountdownModal;

    c.querySelectorAll('[data-hcat]').forEach((b) => { b.onclick = () => { state.habitCat = b.dataset.hcat; saveState(); render(); }; });
    c.querySelectorAll('[data-hid]').forEach((btn) => {
      btn.onclick = (e) => {
        const h = state.habits.find((x) => x.id === btn.dataset.hid); if (!h) return;
        const was = !!h.log[TODAY]; h.log[TODAY] = !was;
        if (!was) { state.xp += 10; popXP(e.clientX, e.clientY, '+10 XP'); }
        else state.xp = Math.max(0, state.xp - 10);
        saveState(); render();
      };
    });
    c.querySelectorAll('[data-energy-idx]').forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.energyIdx);
        state.energy[i] = state.energy[i] >= 95 ? 40 : Math.min(100, state.energy[i] + 15);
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

  // 2. TODAY WORKSPACE — Morning / Afternoon (NOW) / Evening (Reel 2) + Time Blocks + Timer
  function renderToday(c) {
    const week = Array.from({ length: 7 }, (_, i) => addDays(getMonday(selectedDate), i));
    const names = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const allTasks = state.tasks.filter((t) => t.date === selectedDate);
    const blocks = state.blocks.filter((b) => b.date === selectedDate).sort((a, b) => a.start - b.start);
    const slotNow = currentSlot();

    c.innerHTML = `
      <section class="soft-card card-pad">
        <div class="section-head">
          <h2>Today</h2>
          <span class="muted">${fmtDateNice(selectedDate)}</span>
        </div>
        <div class="week-strip">
          ${week.map((d, i) => `
            <button type="button" class="week-day-pill ${d === selectedDate ? 'selected' : ''}" data-dpick="${d}">
              <span class="wd-name">${names[i]}</span>
              <span class="wd-num">${fromKey(d).getDate()}</span>
            </button>
          `).join('')}
        </div>
      </section>

      <div class="plan-grid">
        <div class="stack">
          <section class="soft-card card-pad">
            <div class="pomo-row">
              <div><p class="eyebrow">${timerMode === 'focus' ? 'Calm Focus' : 'Gentle Break'}</p><div id="pomoVal" class="pomo-num">${fmtTimer(timerSec)}</div></div>
              <div class="btn-group">
                <button id="pomoMode" class="btn-soft">${timerMode === 'focus' ? 'Break' : 'Focus'}</button>
                <button id="pomoToggle" class="btn-primary">${timerId ? 'Pause' : 'Start'}</button>
              </div>
            </div>
          </section>

          <section class="soft-card card-pad">
            <div class="section-head"><h3>Add Task</h3><span class="muted">${allTasks.filter((t) => t.done).length}/${allTasks.length} done</span></div>
            <form id="taskForm" class="task-form">
              <input id="taskInp" type="text" required placeholder="What matters today?" class="input-base"/>
              <select id="taskSlot" class="input-base">
                <option value="morning">Morning</option>
                <option value="afternoon" ${slotNow === 'afternoon' ? 'selected' : ''}>Afternoon</option>
                <option value="evening" ${slotNow === 'evening' ? 'selected' : ''}>Evening</option>
              </select>
              <button type="submit" class="btn-primary">Add</button>
            </form>

            ${['morning', 'afternoon', 'evening'].map((slot) => {
              const items = allTasks.filter((t) => (t.slot || 'morning') === slot);
              return `
                <div class="stack-sm" style="margin-top:4px;">
                  <div style="display:flex;align-items:center;gap:8px;">
                    <span class="eyebrow">${slot}</span>
                    ${slot === slotNow && selectedDate === TODAY ? '<span class="now-badge">NOW</span>' : ''}
                  </div>
                  ${items.length ? items.map((t) => `
                    <div class="task-row">
                      <button type="button" data-ttog="${t.id}" class="check-circle ${t.done ? 'done' : ''}" aria-label="Toggle task">
                        ${t.done ? '<svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg>' : ''}
                      </button>
                      <span class="task-text ${t.done ? 'done' : ''}">${esc(t.text)}</span>
                      ${t.tag ? `<span class="tag-pill">${esc(t.tag)}</span>` : ''}
                      <button type="button" data-tdel="${t.id}" class="icon-x" aria-label="Delete">×</button>
                    </div>
                  `).join('') : '<p class="muted" style="font-size:12px;">Open space</p>'}
                </div>
              `;
            }).join('')}
          </section>

          <section class="soft-card card-pad">
            <div class="section-head"><h3>Daily Journal</h3><span id="noteHint" class="muted">Auto-saved</span></div>
            <textarea id="noteArea" rows="3" placeholder="Write freely..." class="input-base">${esc(state.notes[selectedDate] || '')}</textarea>
          </section>
        </div>

        <section class="soft-card card-pad">
          <div class="section-head"><h3>Time Blocks</h3><button id="addBlkBtn" class="btn-primary">+ Block</button></div>
          <div>
            ${HOURS.map((hr) => {
              const here = blocks.filter((b) => Math.floor(b.start) === hr);
              return `
                <div class="time-slot" data-slot="${hr}">
                  <div class="time-label">${fmtHour(hr)}</div>
                  <div class="time-body">
                    ${here.map((b) => `
                      <div class="block-card" data-blk="${b.id}">
                        <div><div style="font-weight:600;${b.done ? 'text-decoration:line-through;opacity:0.6;' : ''}">${esc(b.title)}</div><div class="muted">${fmtRange(b.start, b.duration)}</div></div>
                        <button type="button" data-bdel="${b.id}" class="icon-x">×</button>
                      </div>
                    `).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      </div>
    `;

    c.querySelectorAll('[data-dpick]').forEach((b) => { b.onclick = () => { selectedDate = b.dataset.dpick; render(); }; });
    c.querySelector('#pomoToggle').onclick = () => {
      if (timerId) { clearInterval(timerId); timerId = null; }
      else timerId = setInterval(() => {
        if (timerSec > 0) { timerSec--; const el = document.getElementById('pomoVal'); if (el) el.textContent = fmtTimer(timerSec); }
        else { clearInterval(timerId); timerId = null; showToast('Focus session done!'); render(); }
      }, 1000);
      render();
    };
    c.querySelector('#pomoMode').onclick = () => { clearInterval(timerId); timerId = null; timerMode = timerMode === 'focus' ? 'break' : 'focus'; timerSec = timerMode === 'focus' ? 25 * 60 : 5 * 60; render(); };
    c.querySelector('#taskForm').onsubmit = (e) => {
      e.preventDefault();
      const text = c.querySelector('#taskInp').value.trim(); if (!text) return;
      state.tasks.push({ id: uid(), date: selectedDate, text, slot: c.querySelector('#taskSlot').value, tag: 'life', done: false });
      saveState(); render(); showToast('Task added');
    };
    c.querySelectorAll('[data-ttog]').forEach((b) => { b.onclick = () => { const t = state.tasks.find((x) => x.id === b.dataset.ttog); if (t) { t.done = !t.done; saveState(); render(); } }; });
    c.querySelectorAll('[data-tdel]').forEach((b) => { b.onclick = () => { state.tasks = state.tasks.filter((x) => x.id !== b.dataset.tdel); saveState(); render(); }; });
    c.querySelector('#noteArea').oninput = (e) => { state.notes[selectedDate] = e.target.value; saveState(); c.querySelector('#noteHint').textContent = 'Saved'; };
    c.querySelector('#addBlkBtn').onclick = () => openBlockModal(9);
    c.querySelectorAll('[data-slot]').forEach((s) => { s.onclick = (e) => { if (!e.target.closest('[data-blk]')) openBlockModal(Number(s.dataset.slot)); }; });
    c.querySelectorAll('[data-bdel]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); state.blocks = state.blocks.filter((x) => x.id !== b.dataset.bdel); saveState(); render(); }; });
  }

  // 3. CALENDAR
  function renderCalendar(c) {
    const y = calendarMonth.getFullYear(), m = calendarMonth.getMonth(), first = new Date(y, m, 1);
    const off = (first.getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate();
    const cells = [...Array(off).fill(null), ...Array.from({ length: dim }, (_, i) => toKey(new Date(y, m, i + 1)))];

    c.innerHTML = `
      <section class="soft-card card-pad">
        <div class="section-head">
          <h2>${first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
          <div class="btn-group"><button id="prevMo" class="btn-soft">Prev</button><button id="nextMo" class="btn-soft">Next</button></div>
        </div>
        <div class="cal-weekdays">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d) => `<div>${d}</div>`).join('')}</div>
        <div class="cal-days">
          ${cells.map((k) => {
            if (!k) return '<div></div>';
            return `<button type="button" class="cal-day ${k === selectedDate ? 'selected' : ''}" data-cday="${k}" style="${k === TODAY && k !== selectedDate ? 'border-color:var(--accent);' : ''}">
              <span class="tabular" style="font-size:12.5px;font-weight:${k === TODAY ? '700' : '500'};">${fromKey(k).getDate()}</span>
              <span class="dot-row">
                ${state.habits.some((h) => h.log[k]) ? '<span class="mini-dot" style="background:var(--accent);"></span>' : ''}
                ${state.tasks.some((t) => t.date === k) ? '<span class="mini-dot" style="background:var(--accent-2);"></span>' : ''}
              </span>
            </button>`;
          }).join('')}
        </div>
      </section>
      <section class="soft-card card-pad">
        <div class="section-head"><h3>${fmtDateNice(selectedDate)}</h3><button id="openDayBtn" class="btn-primary">Open Today</button></div>
        <p class="muted">${state.tasks.filter((t) => t.date === selectedDate).length} tasks · ${state.blocks.filter((b) => b.date === selectedDate).length} blocks · ${state.habits.filter((h) => h.log[selectedDate]).length}/${state.habits.length} habits</p>
      </section>
    `;
    c.querySelector('#prevMo').onclick = () => { calendarMonth = new Date(y, m - 1, 1); render(); };
    c.querySelector('#nextMo').onclick = () => { calendarMonth = new Date(y, m + 1, 1); render(); };
    c.querySelectorAll('[data-cday]').forEach((b) => { b.onclick = () => { selectedDate = b.dataset.cday; render(); }; });
    c.querySelector('#openDayBtn').onclick = () => { activeTab = 'today'; render(); };
  }

  // 4. GOALS, MONEY & THEMES
  function renderGoalsMoney(c) {
    const savedTotal = state.transactions.filter((t) => t.type === 'save').reduce((a, t) => a + t.amount, 0);
    const spentTotal = state.transactions.filter((t) => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
    const savePct = Math.min(100, Math.round((savedTotal / (state.moneyGoal || 50000)) * 100));
    const activeTheme = document.documentElement.getAttribute('data-theme') || 'sage';

    c.innerHTML = `
      <!-- Theme Picker (Reel 2 personalization!) -->
      <section class="soft-card card-pad">
        <div class="section-head"><h2>Color Theme</h2><span class="muted">Pick your vibe</span></div>
        <div class="theme-grid">
          ${THEMES.map((t) => `
            <button type="button" class="theme-swatch ${activeTheme === t.id ? 'active' : ''}" data-pick-theme="${t.id}">
              <span class="swatch-bar" style="background:${t.bar};"></span>
              <span style="font-size:12.5px;font-weight:600;">${t.name}</span>
            </button>
          `).join('')}
        </div>
      </section>

      <!-- All Goals -->
      <section class="soft-card card-pad">
        <div class="section-head"><h2>Goals</h2><button id="addGoalBtn" class="btn-primary">+ Goal</button></div>
        <div class="goal-list">
          ${state.goals.map((g) => {
            const pct = g.target ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
            return `<div class="goal-row">
              <div class="goal-left">${ringSvg(pct, 36, g.color)}<div><p class="goal-title">${esc(g.title)}</p><p class="goal-sub">${g.current}/${g.target} ${esc(g.unit)} · ${pct}%</p></div></div>
              <div class="btn-group"><button class="goal-plus" data-ginc="${g.id}">+1</button><button class="icon-x" data-gdel="${g.id}">×</button></div>
            </div>`;
          }).join('')}
        </div>
      </section>

      <!-- Quick Money & Savings Log (Reel 1 + 2!) -->
      <section class="soft-card card-pad">
        <div class="section-head">
          <div style="display:flex;align-items:center;gap:12px;">
            ${ringSvg(savePct, 42, '#c98845')}
            <div>
              <h2>Money & Savings</h2>
              <p class="muted tabular">Saved ₹${savedTotal.toLocaleString('en-IN')} · Spent ₹${spentTotal.toLocaleString('en-IN')}</p>
            </div>
          </div>
          <button id="addMoneyBtn" class="btn-primary">+ Entry</button>
        </div>
        <div class="stack-sm">
          ${state.transactions.slice(0, 6).map((tr) => `
            <div class="money-row">
              <span>${tr.type === 'save' ? '💰' : '🧾'} ${esc(tr.label)}</span>
              <strong class="tabular" style="color:${tr.type === 'save' ? '#2f7a58' : '#b85040'};">${tr.type === 'save' ? '+' : '−'}₹${tr.amount.toLocaleString('en-IN')}</strong>
            </div>
          `).join('')}
        </div>
      </section>

      <!-- Backup -->
      <section class="soft-card card-pad">
        <h3>Backup & Data</h3>
        <p class="muted">Saved locally on your Android device (offline ready).</p>
        <div class="btn-group">
          <button id="exportBtn" class="btn-soft">Export JSON</button>
          <label class="btn-soft" style="display:inline-flex;align-items:center;cursor:pointer;">Import JSON<input id="importInp" type="file" accept="application/json" class="hidden"/></label>
          <button id="resetBtn" class="btn-soft" style="color:#b84545;">Reset Demo</button>
        </div>
      </section>
    `;

    c.querySelectorAll('[data-pick-theme]').forEach((b) => { b.onclick = () => { applyTheme(b.dataset.pickTheme); render(); showToast('Theme updated'); }; });
    c.querySelector('#addGoalBtn').onclick = openGoalModal;
    c.querySelector('#addMoneyBtn').onclick = openMoneyModal;
    c.querySelectorAll('[data-ginc]').forEach((b) => { b.onclick = () => { const g = state.goals.find((x) => x.id === b.dataset.ginc); if (g) { g.current = Math.min(g.target, g.current + 1); saveState(); render(); } }; });
    c.querySelectorAll('[data-gdel]').forEach((b) => { b.onclick = () => { state.goals = state.goals.filter((x) => x.id !== b.dataset.gdel); saveState(); render(); }; });
    c.querySelector('#exportBtn').onclick = () => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
      a.download = `dayflow-backup-${TODAY}.json`; a.click(); showToast('Backup exported');
    };
    c.querySelector('#importInp').onchange = (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (Array.isArray(d.habits)) { state = d; saveState(); render(); showToast('Imported'); } } catch { showToast('Invalid JSON'); } };
      r.readAsText(f);
    };
    c.querySelector('#resetBtn').onclick = () => { state = seed(); selectedDate = TODAY; saveState(); render(); showToast('Demo restored'); };
  }

  // Modals
  function openThemeModal() {
    const cur = document.documentElement.getAttribute('data-theme') || 'sage';
    openModal(`
      <div class="section-head"><h3>Color Theme</h3><button id="closeM" class="icon-x">✕</button></div>
      <div class="theme-grid">
        ${THEMES.map((t) => `<button type="button" class="theme-swatch ${cur === t.id ? 'active' : ''}" data-mt="${t.id}"><span class="swatch-bar" style="background:${t.bar};"></span><span style="font-size:12.5px;font-weight:600;">${t.name}</span></button>`).join('')}
      </div>
    `, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelectorAll('[data-mt]').forEach((b) => { b.onclick = () => { applyTheme(b.dataset.mt); closeModal(); render(); showToast('Theme applied'); }; });
    });
  }

  function openIdeasModal() {
    openModal(`
      <div class="section-head"><h3>Library of Ideas</h3><button id="closeM" class="icon-x">✕</button></div>
      <p class="muted">Tap any habit to add it straight to your garden.</p>
      <div class="stack-sm" style="max-height:55vh;overflow-y:auto;">
        ${IDEAS_LIBRARY.map((it, i) => `<button type="button" class="qa-item" data-idea="${i}"><span>➕</span><div><div>${esc(it.name)}</div><div class="muted">${esc(it.sub)} · ${it.category}</div></div></button>`).join('')}
      </div>
    `, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelectorAll('[data-idea]').forEach((b) => {
        b.onclick = () => {
          const it = IDEAS_LIBRARY[Number(b.dataset.idea)];
          state.habits.push({ id: uid(), name: it.name, sub: it.sub, category: it.category, pastel: it.pastel, log: {} });
          saveState(); closeModal(); activeTab = 'home'; render(); showToast(`Added "${it.name}"`);
        };
      });
    });
  }

  function openQuickAdd() {
    openModal(`
      <div class="section-head"><h3>Quick Add</h3><button id="closeM" class="icon-x">✕</button></div>
      <div class="stack-sm">
        <button class="qa-item" id="qaH"><span>🌿</span><span>New Habit</span></button>
        <button class="qa-item" id="qaT"><span>✓</span><span>New Task for Today</span></button>
        <button class="qa-item" id="qaB"><span>◷</span><span>Schedule Time Block</span></button>
        <button class="qa-item" id="qaM"><span>💰</span><span>Log Expense or Saving</span></button>
        <button class="qa-item" id="qaI"><span>💡</span><span>Browse Habit Ideas</span></button>
      </div>
    `, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelector('#qaH').onclick = openHabitModal;
      m.querySelector('#qaT').onclick = () => { closeModal(); activeTab = 'today'; render(); setTimeout(() => document.getElementById('taskInp')?.focus(), 50); };
      m.querySelector('#qaB').onclick = () => openBlockModal(10);
      m.querySelector('#qaM').onclick = openMoneyModal;
      m.querySelector('#qaI').onclick = openIdeasModal;
    });
  }

  function openHabitModal() {
    openModal(`
      <div class="section-head"><h3>New Habit</h3><button id="closeM" class="icon-x">✕</button></div>
      <form id="hForm" class="stack-sm">
        <div><label class="field-label">Name</label><input id="hName" required placeholder="e.g. Meditate 10 min" class="input-base"/></div>
        <div class="form-row-2">
          <div><label class="field-label">Subtitle</label><input id="hSub" placeholder="Daily" class="input-base"/></div>
          <div><label class="field-label">Category</label><select id="hCat" class="input-base"><option>Health</option><option>Mind</option><option>Money</option></select></div>
        </div>
        <div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Create</button></div></div>
      </form>
    `, (m) => {
      m.querySelector('#hName').focus(); m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#hForm').onsubmit = (e) => {
        e.preventDefault();
        state.habits.push({ id: uid(), name: m.querySelector('#hName').value.trim(), sub: m.querySelector('#hSub').value.trim() || 'Daily', category: m.querySelector('#hCat').value, pastel: state.habits.length % PASTELS.length, log: {} });
        saveState(); closeModal(); activeTab = 'home'; render(); showToast('Habit planted');
      };
    });
  }

  function openBlockModal(defaultHour) {
    openModal(`
      <div class="section-head"><h3>Time Block</h3><button id="closeM" class="icon-x">✕</button></div>
      <form id="bForm" class="stack-sm">
        <div><label class="field-label">Title</label><input id="bTitle" required placeholder="e.g. Deep work" class="input-base"/></div>
        <div class="form-row-2">
          <div><label class="field-label">Start</label><select id="bStart" class="input-base">${HOURS.flatMap((h) => [h, h + 0.5]).map((t) => `<option value="${t}" ${t === defaultHour ? 'selected' : ''}>${Math.floor(t) % 12 || 12}:${t % 1 ? '30' : '00'} ${t >= 12 ? 'PM' : 'AM'}</option>`).join('')}</select></div>
          <div><label class="field-label">Duration</label><select id="bDur" class="input-base">${[0.5,1,1.5,2,3].map((d) => `<option value="${d}" ${d === 1 ? 'selected' : ''}>${d} hr</option>`).join('')}</select></div>
        </div>
        <div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Save</button></div></div>
      </form>
    `, (m) => {
      m.querySelector('#bTitle').focus(); m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#bForm').onsubmit = (e) => {
        e.preventDefault();
        state.blocks.push({ id: uid(), date: selectedDate, title: m.querySelector('#bTitle').value.trim(), start: Number(m.querySelector('#bStart').value), duration: Number(m.querySelector('#bDur').value), done: false });
        saveState(); closeModal(); activeTab = 'today'; render(); showToast('Scheduled');
      };
    });
  }

  function openGoalModal() {
    openModal(`
      <div class="section-head"><h3>New Goal</h3><button id="closeM" class="icon-x">✕</button></div>
      <form id="gForm" class="stack-sm">
        <div><label class="field-label">Title</label><input id="gTitle" required placeholder="e.g. Read 12 books" class="input-base"/></div>
        <div class="form-row-2">
          <div><label class="field-label">Target</label><input id="gTarget" type="number" min="1" value="12" class="input-base"/></div>
          <div><label class="field-label">Unit</label><input id="gUnit" value="books" class="input-base"/></div>
        </div>
        <div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Add</button></div></div>
      </form>
    `, (m) => {
      m.querySelector('#gTitle').focus(); m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#gForm').onsubmit = (e) => {
        e.preventDefault();
        const cols = ['#4f8f73', '#c06b82', '#5e99c9', '#c98845', '#8e71bd'];
        state.goals.push({ id: uid(), title: m.querySelector('#gTitle').value.trim(), current: 0, target: Number(m.querySelector('#gTarget').value) || 10, unit: m.querySelector('#gUnit').value.trim() || 'steps', color: cols[state.goals.length % cols.length] });
        saveState(); closeModal(); render(); showToast('Goal added');
      };
    });
  }

  function openMoneyModal() {
    openModal(`
      <div class="section-head"><h3>Log Money</h3><button id="closeM" class="icon-x">✕</button></div>
      <form id="mForm" class="stack-sm">
        <div><label class="field-label">Label</label><input id="mLabel" required placeholder="e.g. Groceries or Savings" class="input-base"/></div>
        <div class="form-row-2">
          <div><label class="field-label">Type</label><select id="mType" class="input-base"><option value="expense">Expense</option><option value="save">Saving</option></select></div>
          <div><label class="field-label">Amount (₹)</label><input id="mAmt" type="number" min="1" required placeholder="500" class="input-base"/></div>
        </div>
        <div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Save</button></div></div>
      </form>
    `, (m) => {
      m.querySelector('#mLabel').focus(); m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#mForm').onsubmit = (e) => {
        e.preventDefault();
        state.transactions.unshift({ id: uid(), type: m.querySelector('#mType').value, label: m.querySelector('#mLabel').value.trim(), amount: Number(m.querySelector('#mAmt').value), date: TODAY });
        saveState(); closeModal(); activeTab = 'goals'; render(); showToast('Entry logged');
      };
    });
  }

  function openCountdownModal() {
    openModal(`
      <div class="section-head"><h3>Edit Countdown</h3><button id="closeM" class="icon-x">✕</button></div>
      <form id="cdForm" class="stack-sm">
        <div><label class="field-label">Event</label><input id="cdTitle" required value="${esc(state.countdown.title)}" class="input-base"/></div>
        <div><label class="field-label">Date</label><input id="cdDate" type="date" required value="${state.countdown.date}" class="input-base"/></div>
        <div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Save</button></div></div>
      </form>
    `, (m) => {
      m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#cdForm').onsubmit = (e) => {
        e.preventDefault(); state.countdown = { title: m.querySelector('#cdTitle').value.trim(), date: m.querySelector('#cdDate').value };
        saveState(); closeModal(); render(); showToast('Countdown updated');
      };
    });
  }

  function openNameModal() {
    openModal(`
      <div class="section-head"><h3>Your Profile</h3><button id="closeM" class="icon-x">✕</button></div>
      <form id="nForm" class="stack-sm">
        <div><label class="field-label">Name</label><input id="nInp" required value="${esc(state.userName)}" class="input-base"/></div>
        <div><label class="field-label">Vision Quote</label><input id="qInp" value="${esc(state.visionQuote)}" class="input-base"/></div>
        <div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Save</button></div></div>
      </form>
    `, (m) => {
      m.querySelector('#nInp').focus(); m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#nForm').onsubmit = (e) => {
        e.preventDefault();
        state.userName = m.querySelector('#nInp').value.trim() || 'Friend';
        state.visionQuote = m.querySelector('#qInp').value.trim() || 'Build calmly, live fully.';
        saveState(); closeModal(); render();
      };
    });
  }

  document.querySelectorAll('.tab-btn').forEach((b) => { b.onclick = () => { activeTab = b.dataset.tab; render(); }; });
  document.getElementById('railLogoBtn').onclick = () => { activeTab = 'home'; render(); };
  document.getElementById('railAddBtn').onclick = openQuickAdd;
  document.getElementById('fabBtn').onclick = openQuickAdd;
  document.getElementById('paletteRailBtn').onclick = openThemeModal;

  render();
})();
