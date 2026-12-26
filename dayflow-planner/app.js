(function () {
  const STORAGE_KEY = 'dayflow_personal_v1';
  const SETTINGS_KEY = 'dayflow_final_settings_v1';
  const WELCOME_KEY = 'dayflow_personal_onboarded_v1';
  const UPDATE_URL_KEY = 'dayflow_update_url';
  const DEFAULT_UPDATE_URL = 'https://github.com/mihir9855/Google-Antigrqavity-All-Apps-data-/releases/download/dayflow-latest/version.json';
  const APP_VERSION = (window.DayflowNative && typeof window.DayflowNative.getVersionName === 'function')
    ? window.DayflowNative.getVersionName()
    : '2.0.2';
  const APP_BUILD = (window.DayflowNative && typeof window.DayflowNative.getVersionCode === 'function')
    ? Number(window.DayflowNative.getVersionCode()) || 2
    : 2;
  let updateState = { status: 'idle', msg: 'Ready to check for updates', latest: null };

  function getUpdateUrl() {
    try { return localStorage.getItem(UPDATE_URL_KEY) || DEFAULT_UPDATE_URL; } catch (e) { return DEFAULT_UPDATE_URL; }
  }
  function setUpdateUrl(u) {
    try { localStorage.setItem(UPDATE_URL_KEY, u || DEFAULT_UPDATE_URL); } catch (e) {}
  }

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  // Final locked palette: Cyan (#06b6d4) + Indigo (#818cf8), Paper Light & Obsidian Dark only
  const FINAL_PRIMARY = '#06b6d4';
  const FINAL_SECONDARY = '#818cf8';
  const THEMES = [
    { id: 'paper',    name: 'Paper Light',   meta: '#f6f4ef' },
    { id: 'obsidian', name: 'Obsidian Dark', meta: '#080c12' },
  ];

  const CAT_COLORS = {
    Health: '#06b6d4',
    Mind:   '#818cf8',
    Growth: '#10b981',
  };

  const FOCUS_AREAS = [
    { id: 'fitness',  icon: '💪', label: 'Fitness & Health',   desc: 'Energy & movement', area: 'health' },
    { id: 'focus',    icon: '🎯', label: 'Focus & Work',       desc: 'Deep productivity', area: 'growth' },
    { id: 'mind',     icon: '🧘', label: 'Mindfulness & Calm', desc: 'Peace & clarity',   area: 'mind' },
    { id: 'learning', icon: '📚', label: 'Learning & Growth',  desc: 'Books & new skills',area: 'growth' },
    { id: 'creative', icon: '✨', label: 'Creative Projects',  desc: 'Build & create',    area: 'creative' },
    { id: 'sleep',    icon: '🌙', label: 'Sleep & Recovery',   desc: 'Rest & routine',    area: 'health' },
  ];

  const HABIT_BANK = {
    fitness: [
      { name: 'Morning walk or workout', sub: '30 min movement', category: 'Health' },
      { name: 'Drink 8 glasses of water', sub: 'Stay hydrated', category: 'Health' },
    ],
    focus: [
      { name: 'Deep work block', sub: '60 min distraction-free', category: 'Growth' },
      { name: 'Plan top 3 priorities', sub: 'Clear daily focus', category: 'Growth' },
    ],
    mind: [
      { name: '10 min calm breathing', sub: 'Reset your mind', category: 'Mind' },
      { name: 'Evening 3-line journal', sub: 'Reflect & unwind', category: 'Mind' },
    ],
    learning: [
      { name: 'Read 20 pages', sub: 'Daily learning', category: 'Growth' },
      { name: 'Practice 1 skill', sub: '25 min deliberate study', category: 'Growth' },
    ],
    creative: [
      { name: 'Create for 30 minutes', sub: 'Design, write, or build', category: 'Mind' },
      { name: 'Capture 1 new idea', sub: 'Keep momentum alive', category: 'Mind' },
    ],
    sleep: [
      { name: 'Digital sunset', sub: 'Screens off 30 min early', category: 'Health' },
      { name: 'Consistent bedtime', sub: 'Restful recovery', category: 'Health' },
    ],
  };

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
    { key: 'health',   label: 'Health',   color: '#06b6d4' },
    { key: 'mind',     label: 'Mind',     color: '#818cf8' },
    { key: 'growth',   label: 'Growth',   color: '#10b981' },
    { key: 'travel',   label: 'Travel',   color: '#38bdf8' },
    { key: 'creative', label: 'Creative', color: '#f472b6' },
  ];

  const HOURS = Array.from({ length: 18 }, (_, i) => i + 6);

  const ICONS = {
    flame: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c.5 4-3 6-3 10a5 5 0 0010 0c0-2-1-4-2-5 0 2-1.5 3-2.5 3 1-3-.5-6.5-2.5-8z"/></svg>',
    bolt: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z"/></svg>',
    target: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
    pulse: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg>',
    pie: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21.21 15.89A10 10 0 118 2.83"/><path d="M22 12A10 10 0 0012 2v10z"/></svg>',
    radar: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 21 8.5 18 20 6 20 3 8.5 12 2"/><circle cx="12" cy="12" r="2.5"/></svg>',
    trophy: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4a2 2 0 01-2-2V5h4M18 9h2a2 2 0 002-2V5h-4M6 4h12v6a6 6 0 01-12 0V4zM12 16v4M8 20h8"/></svg>',
    grid: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    check: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>',
    spark: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>',
  };

  function loadSettings() {
    const def = { theme: 'paper' };
    try {
      const p = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
      if (p && (p.theme === 'paper' || p.theme === 'obsidian')) return { theme: p.theme };
    } catch (e) {}
    return def;
  }
  let settings = {
    ...loadSettings(),
    primary: FINAL_PRIMARY,
    secondary: FINAL_SECONDARY,
    font: 'sans',       // Locked: Jakarta Sans
    density: 'sharp',   // Locked: Crisp & Sharp
    graphics: { smooth: true, grid: true, glow: true, animate: true, labels: true }, // All permanently ON
  };

  function applySettings() {
    const root = document.documentElement;
    root.setAttribute('data-theme', settings.theme || 'paper');
    root.style.setProperty('--accent', FINAL_PRIMARY);
    root.style.setProperty('--accent-2', FINAL_SECONDARY);
    root.setAttribute('data-font', 'sans');
    root.setAttribute('data-density', 'sharp');
    const th = THEMES.find((t) => t.id === settings.theme) || THEMES[0];
    const meta = document.getElementById('themeColorMeta');
    if (meta) meta.setAttribute('content', th.meta);
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ theme: settings.theme })); } catch (e) {}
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
    return {
      userName: 'Friend',
      visionQuote: 'Build your own rhythm, one day at a time.',
      xp: 0,
      habitCat: 'All',
      countdown: { title: '30-Day Milestone', date: addDays(TODAY, 30) },
      energy: [50, 50, 50, 50, 50, 50, 50],
      balance: { health: 50, mind: 50, growth: 50, travel: 50, creative: 50 },
      habits: [],
      goals: [],
      tasks: [],
      blocks: [],
      notes: {},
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
  let activeTab = 'dashboard'; // Dashboard IS the Home page!
  let calendarMonth = new Date(fromKey(TODAY).getFullYear(), fromKey(TODAY).getMonth(), 1);
  let timerMode = 'focus', timerSec = 25 * 60, timerId = null;

  const TAB_TITLES = {
    dashboard: 'Dashboard',
    habits: 'Habits & Goals',
    today: 'Today Focus',
    calendar: 'Calendar',
    settings: 'Theme & Settings',
  };

  function fmtTimer(s) { return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
  function greeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
  function currentSlot() { const h = new Date().getHours(); return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'; }
  function computeStreak(h) { let s = 0, c = h.log[TODAY] ? TODAY : addDays(TODAY, -1); while (h.log[c]) { s++; c = addDays(c, -1); } return s; }
  function overallStreak() { let s = 0, c = state.habits.some((h) => h.log[TODAY]) ? TODAY : addDays(TODAY, -1); while (state.habits.some((h) => h.log[c])) { s++; c = addDays(c, -1); } return s; }

  // Animated Welcome & Personalized Onboarding Quiz
  const welcomeEl = document.getElementById('welcomeScreen');
  const onboardCard = document.getElementById('onboardCard');
  let obStep = 0;
  let obData = {
    name: '',
    rhythm: 'early',
    focus: ['fitness', 'focus'],
    intensity: 5,
    goal: 'Build a consistent daily routine',
    eventTitle: '',
    eventDate: addDays(TODAY, 30),
  };

  const ANIM_LOGO_SVG = `
    <div class="anim-logo-wrap" aria-hidden="true">
      <svg class="welcome-logo" viewBox="0 0 128 128" fill="none">
        <defs>
          <linearGradient id="obGrad" x1="20" y1="18" x2="108" y2="110" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="var(--accent)"/>
            <stop offset="100%" stop-color="var(--accent-2)"/>
          </linearGradient>
        </defs>
        <rect width="128" height="128" rx="30" fill="rgba(6,182,212,0.08)" stroke="url(#obGrad)" stroke-opacity="0.45" stroke-width="2.5"/>
        <path class="anim-hex" d="M64 22L99 42v44L64 106 29 86V42L64 22z" stroke="url(#obGrad)" stroke-width="7" stroke-linejoin="round" fill="url(#obGrad)" fill-opacity="0.12"/>
        <path class="anim-wave" d="M40 72C48 72 51 54 60 54s11 24 20 24c4 0 6-6 8-12" stroke="var(--text)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <circle class="anim-node" cx="88" cy="48" r="6" fill="var(--accent)"/>
      </svg>
    </div>`;

  function buildPersonalState(ans) {
    const nm = (ans.name || '').trim() || 'Friend';
    const selectedFocus = ans.focus.length ? ans.focus : ['fitness', 'focus'];
    const targetCount = Number(ans.intensity) || 5;

    // Generate habits strictly from selected focus areas
    const pool = [];
    for (let round = 0; round < 2; round++) {
      for (const fid of selectedFocus) {
        const list = HABIT_BANK[fid] || [];
        if (list[round]) pool.push(list[round]);
      }
    }
    const chosen = pool.slice(0, targetCount);
    const habits = chosen.map((h, i) => ({
      id: `h_${uid()}_${i}`,
      name: h.name,
      sub: h.sub,
      category: h.category,
      pastel: i % 6,
      log: {},
    }));

    // Peak energy rhythm -> quote, task slots, time blocks
    const rhythmCfg = {
      early:    { slot: 'morning',   quote: 'Own the morning, own the day.',            start: 6.5, block1: 'Morning routine', block2: 'Deep focus session', block3: 'Active recharge' },
      balanced: { slot: 'afternoon', quote: 'Steady momentum beats perfection.',         start: 8.5, block1: 'Plan & warm up',  block2: 'Main priority work', block3: 'Reflect & unwind' },
      night:    { slot: 'evening',   quote: 'Quiet focus unlocks your best ideas.',      start: 10,  block1: 'Slow start',      block2: 'Afternoon flow',     block3: 'Evening deep work' },
    }[ans.rhythm] || { slot: 'morning', quote: 'Small steps every day.', start: 8, block1: 'Morning setup', block2: 'Focus block', block3: 'Review day' };

    const tasks = [
      { id: uid(), date: TODAY, text: `Set up your ${rhythmCfg.slot} routine`, slot: rhythmCfg.slot, tag: 'start', done: false },
      { id: uid(), date: TODAY, text: chosen[0] ? chosen[0].name : 'Complete your first habit', slot: 'morning', tag: 'habit', done: false },
      { id: uid(), date: TODAY, text: `Work toward: ${ans.goal || 'My main goal'}`, slot: rhythmCfg.slot, tag: 'goal', done: false },
    ];

    const blocks = [
      { id: uid(), date: TODAY, title: rhythmCfg.block1, start: rhythmCfg.start,     duration: 1,   done: false },
      { id: uid(), date: TODAY, title: rhythmCfg.block2, start: rhythmCfg.start + 2, duration: 1.5, done: false },
      { id: uid(), date: TODAY, title: rhythmCfg.block3, start: rhythmCfg.start + 6, duration: 1,   done: false },
    ];

    const goals = [
      { id: uid(), title: (ans.goal || 'Build a consistent daily routine').trim(), current: 0, target: 30, unit: 'days', color: '#06b6d4' },
    ];
    if (selectedFocus.includes('learning')) {
      goals.push({ id: uid(), title: 'Finish reading 1 book', current: 0, target: 200, unit: 'pages', color: '#818cf8' });
    }
    if (selectedFocus.includes('fitness')) {
      goals.push({ id: uid(), title: 'Complete 20 workouts', current: 0, target: 20, unit: 'sessions', color: '#10b981' });
    }

    const bal = { health: 40, mind: 40, growth: 40, travel: 40, creative: 40 };
    selectedFocus.forEach((fid) => {
      const f = FOCUS_AREAS.find((x) => x.id === fid);
      if (f) bal[f.area] = 75;
    });

    return {
      userName: nm,
      visionQuote: rhythmCfg.quote,
      xp: 0,
      habitCat: 'All',
      countdown: {
        title: (ans.eventTitle || '').trim() || '30-Day Milestone',
        date: ans.eventDate || addDays(TODAY, 30),
      },
      energy: [50, 50, 50, 50, 50, 50, 50],
      balance: bal,
      habits,
      goals,
      tasks,
      blocks,
      notes: { [TODAY]: `Day 1 in Dayflow! Focus: ${(ans.goal || 'stay consistent').trim()}.` },
    };
  }

  function renderOnboarding() {
    if (!onboardCard) return;
    const totalQ = 4;
    const progHtml = obStep >= 1 && obStep <= totalQ ? `
      <div class="ob-top">
        <button type="button" class="ob-back" id="obBackBtn" aria-label="Back">←</button>
        <div class="ob-prog-track"><div class="ob-prog-fill" style="width:${(obStep / totalQ) * 100}%;"></div></div>
        <span class="ob-step-lbl">${obStep}/${totalQ}</span>
      </div>` : '';

    let body = '';
    if (obStep === 0) {
      body = `
        ${ANIM_LOGO_SVG}
        <span class="welcome-badge">Dayflow · Personal Life OS</span>
        <h1 class="welcome-title">Build your<br/>own rhythm.</h1>
        <p class="welcome-sub">Answer 4 quick questions and we'll craft your custom habits, daily plan, time blocks, and dashboard — zero clutter.</p>
        <button type="button" class="welcome-cta" id="obNextBtn">
          <span>Personalize My App</span>
          <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
        </button>`;
    } else if (obStep === 1) {
      body = `${progHtml}
        <h2 class="ob-q-title">First, tell us about you</h2>
        <p class="ob-q-sub">We'll shape your daily schedule around your energy.</p>
        <div class="ob-field">
          <label for="obNameInp">What should we call you?</label>
          <input id="obNameInp" type="text" class="input-base" value="${esc(obData.name)}" placeholder="Your name (e.g. Mihir)"/>
        </div>
        <div class="ob-field">
          <label>When is your peak energy?</label>
          <div class="ob-grid-3">
            ${[['early','🌅','Early Bird','6 AM start'],['balanced','☀️','Balanced','8:30 AM'],['night','🌙','Night Owl','10 AM+']].map(([id, ico, lbl, sub]) => `
              <button type="button" class="ob-choice ${obData.rhythm === id ? 'active' : ''}" data-rhythm="${id}">
                <span class="ob-choice-ico">${ico}</span><strong>${lbl}</strong><span>${sub}</span>
              </button>`).join('')}
          </div>
        </div>
        <button type="button" class="welcome-cta" id="obNextBtn">Continue →</button>`;
    } else if (obStep === 2) {
      body = `${progHtml}
        <h2 class="ob-q-title">What matters most?</h2>
        <p class="ob-q-sub">Pick 1 or more focus areas for your habits.</p>
        <div class="ob-grid-2">
          ${FOCUS_AREAS.map((f) => `
            <button type="button" class="ob-choice ${obData.focus.includes(f.id) ? 'active' : ''}" data-focus="${f.id}">
              <span class="ob-choice-ico">${f.icon}</span><strong>${f.label}</strong><span>${f.desc}</span>
            </button>`).join('')}
        </div>
        <button type="button" class="welcome-cta" id="obNextBtn">Continue →</button>`;
    } else if (obStep === 3) {
      body = `${progHtml}
        <h2 class="ob-q-title">Daily habit pace?</h2>
        <p class="ob-q-sub">Start comfortable so you build lasting streaks.</p>
        <div class="ob-grid-3">
          ${[[3,'🌱','Light','3 habits'],[5,'⚡','Steady','5 habits'],[7,'🚀','Ambitious','7 habits']].map(([n, ico, lbl, sub]) => `
            <button type="button" class="ob-choice ${obData.intensity === n ? 'active' : ''}" data-int="${n}">
              <span class="ob-choice-ico">${ico}</span><strong>${lbl}</strong><span>${sub}</span>
            </button>`).join('')}
        </div>
        <button type="button" class="welcome-cta" id="obNextBtn">Continue →</button>`;
    } else if (obStep === 4) {
      body = `${progHtml}
        <h2 class="ob-q-title">Your #1 goal right now</h2>
        <p class="ob-q-sub">We'll track it right at the top of your routine.</p>
        <div class="ob-field">
          <label for="obGoalInp">Main Goal</label>
          <input id="obGoalInp" type="text" class="input-base" value="${esc(obData.goal)}" placeholder="e.g. Build a daily routine"/>
        </div>
        <div class="ob-chips">
          ${['Build a daily routine','Get fitter & healthier','Finish my big project','Read more books'].map((g) => `<button type="button" class="ob-chip" data-gchip="${g}">${g}</button>`).join('')}
        </div>
        <div class="form-row-2" style="width:100%;text-align:left;">
          <div class="ob-field"><label for="obEvTitle">Milestone (optional)</label><input id="obEvTitle" type="text" class="input-base" value="${esc(obData.eventTitle)}" placeholder="e.g. 30-Day Check"/></div>
          <div class="ob-field"><label for="obEvDate">Target Date</label><input id="obEvDate" type="date" class="input-base" value="${obData.eventDate}"/></div>
        </div>
        <button type="button" class="welcome-cta" id="obBuildBtn">Build My Dayflow ✨</button>`;
    } else if (obStep === 5) {
      const tags = obData.focus.map((id) => FOCUS_AREAS.find((f) => f.id === id)?.label).filter(Boolean);
      body = `
        <div class="build-ring" aria-hidden="true"></div>
        <h2 class="ob-q-title">Crafting your plan...</h2>
        <p class="ob-q-sub">Setting up ${obData.intensity} habits, time blocks, and your dashboard.</p>
        <div class="build-tags">${tags.map((t) => `<span class="build-tag">✓ ${esc(t)}</span>`).join('')}</div>`;
    }

    onboardCard.innerHTML = `<div class="onboard-step-anim" style="width:100%;display:flex;flex-direction:column;align-items:center;gap:13px;">${body}</div>`;

    const back = onboardCard.querySelector('#obBackBtn');
    if (back) back.onclick = () => { obStep = Math.max(0, obStep - 1); renderOnboarding(); };

    const next = onboardCard.querySelector('#obNextBtn');
    if (next) next.onclick = () => {
      if (obStep === 1) {
        const inp = onboardCard.querySelector('#obNameInp');
        if (inp) obData.name = inp.value.trim();
      }
      if (obStep === 2 && !obData.focus.length) obData.focus = ['fitness'];
      obStep++; renderOnboarding();
    };

    onboardCard.querySelectorAll('[data-rhythm]').forEach((b) => { b.onclick = () => { obData.rhythm = b.dataset.rhythm; const inp = onboardCard.querySelector('#obNameInp'); if (inp) obData.name = inp.value; renderOnboarding(); }; });
    onboardCard.querySelectorAll('[data-focus]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.focus;
        if (obData.focus.includes(id)) {
          if (obData.focus.length > 1) obData.focus = obData.focus.filter((x) => x !== id);
        } else {
          obData.focus.push(id);
        }
        renderOnboarding();
      };
    });
    onboardCard.querySelectorAll('[data-int]').forEach((b) => { b.onclick = () => { obData.intensity = Number(b.dataset.int); renderOnboarding(); }; });
    onboardCard.querySelectorAll('[data-gchip]').forEach((b) => { b.onclick = () => { obData.goal = b.dataset.gchip; const gi = onboardCard.querySelector('#obGoalInp'); if (gi) gi.value = obData.goal; }; });

    const buildBtn = onboardCard.querySelector('#obBuildBtn');
    if (buildBtn) buildBtn.onclick = () => {
      obData.goal = onboardCard.querySelector('#obGoalInp')?.value.trim() || 'Build a consistent daily routine';
      obData.eventTitle = onboardCard.querySelector('#obEvTitle')?.value.trim() || '';
      obData.eventDate = onboardCard.querySelector('#obEvDate')?.value || addDays(TODAY, 30);
      obStep = 5; renderOnboarding();
      setTimeout(() => {
        state = buildPersonalState(obData);
        selectedDate = TODAY;
        activeTab = 'dashboard';
        saveState();
        hideWelcome();
        render(true);
        showToast(`Welcome, ${state.userName}! Your plan is ready.`);
      }, 1250);
    };
  }

  function showWelcome() {
    obStep = 0;
    obData.name = state.userName || '';
    if (welcomeEl) welcomeEl.classList.remove('hidden');
    renderOnboarding();
  }
  function hideWelcome() {
    if (welcomeEl) welcomeEl.classList.add('hidden');
    try { localStorage.setItem(WELCOME_KEY, '1'); } catch (e) {}
  }
  try { if (!localStorage.getItem(WELCOME_KEY)) showWelcome(); } catch (e) { showWelcome(); }

  // Toast / Undo Snackbar
  function showToast(msg, onUndo) {
    const el = document.getElementById('toast');
    if (onUndo) {
      el.innerHTML = `<span>${esc(msg)}</span><button type="button" class="toast-undo" id="toastUndoBtn">Undo</button>`;
      el.querySelector('#toastUndoBtn').onclick = () => { el.classList.add('hidden'); onUndo(); };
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

  function ringSvg(pct, size = 104, color = 'var(--accent)', stroke = 9) {
    const r = (size - stroke - 4) / 2, circ = 2 * Math.PI * r, off = circ * (1 - Math.min(1, Math.max(0, pct) / 100));
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg);flex-shrink:0;">
      <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--surface-soft)" stroke-width="${stroke}"/>
      <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${off}" class="${settings.graphics.glow ? 'svg-glow' : ''}"/>
    </svg>`;
  }

  function sparklineSvg(vals, color = 'var(--accent)') {
    const W = 120, H = 28, pad = 3;
    const maxV = Math.max(100, ...vals), minV = Math.min(0, ...vals);
    const pts = vals.map((v, i) => [pad + (i / (vals.length - 1)) * (W - pad * 2), H - pad - ((v - minV) / (maxV - minV || 1)) * (H - pad * 2)]);
    const d = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    return `<svg class="mini-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  // Weekly Curve with ZERO overlapping labels
  function smoothAreaChartSvg(values, labels, counts) {
    const W = 540, H = 212, padL = 48, padR = 26, padT = 28, padB = 34;
    const gW = W - padL - padR, gH = H - padT - padB;
    const maxV = Math.max(100, ...values);
    const pts = values.map((v, i) => ({
      x: padL + (i / (values.length - 1)) * gW,
      y: padT + gH - (v / maxV) * gH,
      v, lbl: labels[i], cnt: counts[i],
    }));

    const linePath = settings.graphics.smooth
      ? pts.reduce((acc, p, i) => {
          if (i === 0) return `M${p.x},${p.y}`;
          const prev = pts[i - 1], cx = (prev.x + p.x) / 2;
          return `${acc} C${cx},${prev.y} ${cx},${p.y} ${p.x},${p.y}`;
        }, '')
      : pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');

    const areaPath = `${linePath} L${pts[pts.length - 1].x},${padT + gH} L${pts[0].x},${padT + gH} Z`;
    const grid = settings.graphics.grid
      ? [0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = padT + gH * (1 - f);
          return `<line x1="${padL - 4}" y1="${y}" x2="${W - padR + 6}" y2="${y}" stroke="var(--border)" stroke-dasharray="${f === 0 ? '' : '3 5'}"/>
                  <text x="${padL - 10}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="var(--text-soft)">${Math.round(f * 100)}%</text>`;
        }).join('')
      : '';
    const last = pts[pts.length - 1];

    return {
      pts, W,
      svg: `<svg id="trendSvg" viewBox="0 0 ${W} ${H}" class="chart-svg ${settings.graphics.glow ? 'glow-on' : ''} ${settings.graphics.animate ? 'anim-on' : ''}" role="img" aria-label="Interactive weekly completion trend">
        <defs>
          <linearGradient id="dfAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.40"/>
            <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.01"/>
          </linearGradient>
          <linearGradient id="dfLineGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="var(--accent)"/>
            <stop offset="100%" stop-color="var(--accent-2)"/>
          </linearGradient>
        </defs>
        ${grid}
        <path d="${areaPath}" fill="url(#dfAreaGrad)"/>
        <path d="${linePath}" fill="none" stroke="url(#dfLineGrad)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" class="svg-glow chart-draw"/>
        <line id="scrubGuide" x1="${last.x}" y1="${padT}" x2="${last.x}" y2="${padT + gH}" stroke="var(--accent-2)" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.65"/>
        <circle id="scrubDot" cx="${last.x}" cy="${last.y}" r="10" fill="var(--accent-2)" opacity="0.24"/>
        ${pts.map((p, i) => {
          const anchor = i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle';
          return `<g>
            <circle cx="${p.x}" cy="${p.y}" r="4.8" fill="var(--surface)" stroke="${i === pts.length - 1 ? 'var(--accent-2)' : 'var(--accent)'}" stroke-width="2.5"/>
            ${settings.graphics.labels ? `<text x="${p.x}" y="${p.y - 12}" text-anchor="${anchor}" font-size="11" font-weight="700" fill="var(--text)">${p.v}%</text>` : ''}
            <text x="${p.x}" y="${H - 10}" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--text-muted)">${p.lbl}</text>
          </g>`;
        }).join('')}
      </svg>`,
    };
  }

  function donutCategorySvg() {
    const cats = ['Health', 'Mind', 'Growth'];
    const colors = ['var(--accent-2)', '#818cf8', 'var(--accent)'];
    const counts = cats.map((cat) => state.habits.filter((h) => h.category === cat).length);
    const total = counts.reduce((a, b) => a + b, 0) || 1;
    const size = 148, r = 52, cx = 74, cy = 74, circ = 2 * Math.PI * r;
    let offset = 0;
    const segs = counts.map((cnt, i) => {
      const dash = (cnt / total) * circ;
      const seg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${colors[i]}" stroke-width="16" stroke-dasharray="${dash} ${circ}" stroke-dashoffset="${-offset}" stroke-linecap="butt"/>`;
      offset += dash;
      return seg;
    }).join('');
    return `
      <div class="donut-layout">
        <div class="ring-box">
          <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg);">
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--surface-soft)" stroke-width="16"/>
            ${segs}
          </svg>
          <div class="ring-center"><span>${total}</span><span style="font-size:10.5px;font-weight:600;color:var(--text-muted);">habits</span></div>
        </div>
        <div class="donut-legend">
          ${cats.map((cat, i) => `
            <div>
              <div class="dl-row"><span class="dl-left"><span class="dl-dot" style="background:${colors[i]};"></span>${cat}</span><strong class="tabular">${counts[i]} (${Math.round((counts[i] / total) * 100)}%)</strong></div>
              <div class="goal-track" style="height:5px;margin-top:5px;"><div class="goal-fill" style="width:${Math.round((counts[i] / total) * 100)}%;background:${colors[i]};"></div></div>
            </div>`).join('')}
        </div>
      </div>`;
  }

  function radarBalanceSvg() {
    const cx = 100, cy = 102, maxR = 68, n = LIFE_AREAS.length;
    const pt = (i, r) => {
      const a = (i * 2 * Math.PI) / n - Math.PI / 2;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    };
    const grids = [0.33, 0.66, 1].map((f) => `<polygon points="${LIFE_AREAS.map((_, i) => pt(i, maxR * f).join(',')).join(' ')}" fill="none" stroke="var(--border)" stroke-dasharray="${f === 1 ? '' : '3 4'}"/>`).join('');
    const spokes = LIFE_AREAS.map((_, i) => { const [x, y] = pt(i, maxR); return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--border)"/>`; }).join('');
    const vals = LIFE_AREAS.map((a, i) => pt(i, ((state.balance[a.key] || 60) / 100) * maxR));
    const labels = LIFE_AREAS.map((a, i) => {
      const [x, y] = pt(i, maxR + 22);
      return `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11.5" font-weight="650" fill="var(--text-muted)">${a.label}</text>`;
    }).join('');
    return `<svg viewBox="-38 -10 276 224" style="width:100%;max-width:280px;height:auto;margin:0 auto;display:block;" class="${settings.graphics.glow ? 'glow-on' : ''}">
      ${grids}${spokes}
      <polygon points="${vals.map((p) => p.join(',')).join(' ')}" fill="var(--accent-2)" fill-opacity="0.22" stroke="var(--accent-2)" stroke-width="2.5" class="svg-glow"/>
      ${vals.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4.5" fill="var(--surface)" stroke="${LIFE_AREAS[i].color}" stroke-width="2.4"/>`).join('')}
      ${labels}
    </svg>`;
  }

  // Draggable Bottom Sheet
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
      dz.addEventListener('pointerdown', (e) => { active = true; startY = e.clientY; dy = 0; modalCard.classList.add('dragging'); dz.setPointerCapture(e.pointerId); });
      dz.addEventListener('pointermove', (e) => { if (!active) return; dy = Math.max(0, e.clientY - startY); modalCard.style.transform = `translateY(${dy}px)`; });
      const finish = () => { if (!active) return; active = false; modalCard.classList.remove('dragging'); if (dy > 90) closeModal(); else modalCard.style.transform = ''; };
      dz.addEventListener('pointerup', finish);
      dz.addEventListener('pointercancel', finish);
    }
    if (onMount) onMount(modalCard);
  }
  function closeModal() { modalCard.style.transform = ''; modalBackdrop.classList.add('hidden'); modalCard.innerHTML = ''; }
  modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) { e.preventDefault(); e.stopPropagation(); closeModal(); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modalBackdrop.classList.contains('hidden')) closeModal(); });

  // Swipe Tasks
  function bindSwipeTasks(container) {
    container.querySelectorAll('[data-swipe-id]').forEach((row) => {
      const id = row.dataset.swipeId;
      let startX = 0, startY = 0, dx = 0, dragging = false, decided = false;
      row.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; startX = e.clientX; startY = e.clientY; dx = 0; dragging = true; decided = false; });
      row.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const mx = e.clientX - startX, my = e.clientY - startY;
        if (!decided) {
          if (Math.abs(my) > Math.abs(mx) && Math.abs(my) > 8) { dragging = false; return; }
          if (Math.abs(mx) > 10) { decided = true; row.classList.add('dragging'); }
        }
        if (decided) { dx = Math.max(-110, Math.min(110, mx)); row.style.transform = `translateX(${dx}px)`; }
      });
      const end = () => {
        if (!dragging) return; dragging = false; row.classList.remove('dragging');
        if (dx > 72) { const t = state.tasks.find((x) => x.id === id); if (t) { t.done = !t.done; saveState(); render(); showToast(t.done ? 'Task done' : 'Task reopened'); } }
        else if (dx < -72) deleteTaskWithUndo(id);
        else row.style.transform = '';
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
    showToast('Task removed', () => { state.tasks.splice(idx, 0, removed); saveState(); render(); });
  }

  let lastTab = null;
  function render(animate = false) {
    const tabChanged = lastTab !== activeTab;
    const prevY = window.scrollY;
    lastTab = activeTab;
    document.querySelectorAll('.tab-btn').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === activeTab ? 'true' : 'false'));
    const viewTag = document.getElementById('topViewTag');
    if (viewTag) viewTag.textContent = TAB_TITLES[activeTab] || 'Dashboard';
    const sp = document.getElementById('topStreakPill');
    if (sp) sp.textContent = `🔥 ${overallStreak()}d`;

    const main = document.getElementById('mainContent');
    const doStagger = animate || tabChanged;
    if (activeTab === 'dashboard') renderDashboard(main, doStagger);
    else if (activeTab === 'habits') renderHabits(main, doStagger);
    else if (activeTab === 'today') renderToday(main, doStagger);
    else if (activeTab === 'calendar') renderCalendar(main, doStagger);
    else renderSettings(main, doStagger);

    try { window.scrollTo({ top: tabChanged ? 0 : prevY, behavior: 'instant' }); }
    catch (e) { window.scrollTo(0, tabChanged ? 0 : prevY); }
  }

  // 1. DASHBOARD (HOME PAGE!)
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
      <section class="home-hero ${s(0)}">
        <div style="min-width:0;">
          <p class="eyebrow" style="color:var(--accent-2);">${fmtDateNice(TODAY)}</p>
          <h1 class="hero-greeting" id="editNameBtn">${greeting()}, ${esc(state.userName)}</h1>
          <span class="hero-quote">"${esc(state.visionQuote)}"</span>
          <div class="hero-cta-row">
            <button type="button" id="goHabitsBtn" class="btn-primary">Habits (${doneH}/${totalH})</button>
            <button type="button" id="goTodayBtn" class="btn-soft">Today Focus</button>
            <button type="button" id="replayWelcomeBtn" class="btn-soft">Welcome</button>
          </div>
        </div>
        <div class="hero-ring-wrap">
          ${ringSvg(dailyPct, 106, 'var(--accent)', 9)}
          <div class="hero-ring-center">
            <span class="hero-pct tabular">${dailyPct}%</span>
            <span class="hero-pct-sub">TODAY</span>
          </div>
        </div>
      </section>

      <div class="kpi-grid ${s(1)}">
        <div class="kpi-tile">
          <div class="kpi-top-row">
            <span class="stat-tile-lbl">Daily Bloom</span>
            <span class="kpi-icon" style="background:color-mix(in srgb,var(--accent) 18%,transparent);color:var(--accent);">${ICONS.pulse}</span>
          </div>
          <span class="kpi-val tabular">${dailyPct}%</span>
          <span class="stat-tile-sub">${doneH} of ${totalH} habits done</span>
          ${sparklineSvg(weekVals, 'var(--accent)')}
        </div>
        <div class="kpi-tile">
          <div class="kpi-top-row">
            <span class="stat-tile-lbl">Weekly Rate</span>
            <span class="kpi-icon" style="background:color-mix(in srgb,var(--accent-2) 18%,transparent);color:var(--accent-2);">${ICONS.target}</span>
          </div>
          <span class="kpi-val tabular">${weeklyAvg}%</span>
          <span class="stat-tile-sub">7-day momentum</span>
          <div class="kpi-bar"><span style="width:${weeklyAvg}%;background:var(--accent-2);"></span></div>
        </div>
        <div class="kpi-tile">
          <div class="kpi-top-row">
            <span class="stat-tile-lbl">30-Day Score</span>
            <span class="kpi-icon" style="background:rgba(56,189,248,0.18);color:#38bdf8;">${ICONS.bolt}</span>
          </div>
          <span class="kpi-val tabular">${consistencyPct}%</span>
          <span class="stat-tile-sub">XP: ${state.xp} earned</span>
          <div class="kpi-bar"><span style="width:${consistencyPct}%;background:#38bdf8;"></span></div>
        </div>
        <div class="kpi-tile">
          <div class="kpi-top-row">
            <span class="stat-tile-lbl">Streak Goal</span>
            <span class="kpi-icon" style="background:rgba(129,140,248,0.20);color:#818cf8;">${ICONS.flame}</span>
          </div>
          <span class="kpi-val tabular">${streak}d</span>
          <span class="stat-tile-sub">Next badge: ${nextMs}d</span>
          <div class="kpi-bar"><span style="width:${msPct}%;background:#818cf8;"></span></div>
        </div>
      </div>

      <section class="bento-card card-pad ${s(2)}">
        <div class="section-head">
          <div class="title-with-icon">
            <span class="chart-head-icon">${ICONS.pulse}</span>
            <div><p class="eyebrow">Tap or drag to scrub</p><h2>Weekly Completion Curve</h2></div>
          </div>
          <span class="scrub-readout tabular" id="scrubReadout">${weekLabels[6]} · ${weekVals[6]}% (${weekCounts[6]}/${totalH})</span>
        </div>
        <div class="chart-wrap">${chart.svg}</div>
      </section>

      <div class="bento-2 ${s(3)}">
        <section class="bento-card card-pad">
          <div class="section-head"><div class="title-with-icon"><span class="chart-head-icon" style="color:var(--accent-2);background:color-mix(in srgb,var(--accent-2) 16%,transparent);">${ICONS.pie}</span><div><p class="eyebrow">Breakdown</p><h3>Habit Categories</h3></div></div></div>
          ${donutCategorySvg()}
        </section>
        <section class="bento-card card-pad">
          <div class="section-head"><div class="title-with-icon"><span class="chart-head-icon" style="color:#818cf8;background:rgba(129,140,248,0.18);">${ICONS.radar}</span><div><p class="eyebrow">Balance Radar</p><h3>5 Core Pillars</h3></div></div></div>
          ${radarBalanceSvg()}
        </section>
      </div>

      <div class="bento-2 ${s(4)}">
        <section class="bento-card card-pad">
          <div class="section-head">
            <div class="title-with-icon"><span class="chart-head-icon">${ICONS.bolt}</span><div><p class="eyebrow">Energy · Tap a day</p><h2 class="tabular">${avgEnergy}%</h2></div></div>
            <span class="muted">Weekly avg</span>
          </div>
          <div class="energy-bars">${['M','T','W','T','F','S','S'].map((lbl, i) => `<button type="button" class="e-col" data-eidx="${i}" title="${state.energy[i]}% energy"><span class="e-track"><span class="e-fill" style="height:${state.energy[i]}%;"></span></span><span class="e-label">${lbl}</span></button>`).join('')}</div>
        </section>
        <section class="bento-card card-pad" style="justify-content:center;">
          <div class="title-with-icon">
            <span class="chart-head-icon" style="color:#f59e0b;background:rgba(245,158,11,0.18);">${ICONS.trophy}</span>
            <div><p class="eyebrow">Streak Milestone</p><h2 class="tabular">${streak} / ${nextMs} days</h2></div>
          </div>
          <p class="muted">${nextMs - streak} days until your next milestone badge.</p>
          <div class="milestone-track"><div class="milestone-fill" style="width:${msPct}%;"></div></div>
          <div class="milestone-stops">${milestones.map((m) => `<span style="${streak >= m ? 'color:var(--accent-2);font-weight:700;' : ''}">${m}d</span>`).join('')}</div>
        </section>
      </div>

      <section class="bento-card card-pad ${s(5)}">
        <div class="section-head">
          <div class="title-with-icon"><span class="chart-head-icon" style="color:var(--accent-2);background:color-mix(in srgb,var(--accent-2) 16%,transparent);">${ICONS.grid}</span><div><p class="eyebrow">Activity Graph</p><h2>Consistency Matrix · ${weeksCols} weeks</h2></div></div>
        </div>
        <div class="heatmap-scroll"><div class="heatmap-matrix">${Array.from({ length: hmDays }, (_, i) => { const d = addDays(TODAY, i - (hmDays - 1)), cnt = state.habits.filter((h) => h.log[d]).length, r = cnt / totalH; return `<span class="hm-sq lvl-${r === 0 ? 0 : r < 0.34 ? 1 : r < 0.67 ? 2 : r < 1 ? 3 : 4}" title="${d}: ${cnt}/${totalH}"></span>`; }).join('')}</div></div>
      </section>
    `;

    c.querySelector('#goHabitsBtn').onclick = () => { activeTab = 'habits'; render(true); };
    c.querySelector('#goTodayBtn').onclick = () => { activeTab = 'today'; render(true); };
    c.querySelector('#replayWelcomeBtn').onclick = showWelcome;
    c.querySelector('#editNameBtn').onclick = openNameModal;

    const svg = c.querySelector('#trendSvg'), readout = c.querySelector('#scrubReadout'), guide = c.querySelector('#scrubGuide'), dot = c.querySelector('#scrubDot');
    if (svg && readout && guide && dot) {
      const selectAtClientX = (clientX) => {
        const rect = svg.getBoundingClientRect();
        const xSvg = ((clientX - rect.left) / rect.width) * chart.W;
        let best = chart.pts[0], bestDist = Infinity;
        for (const p of chart.pts) { const d = Math.abs(p.x - xSvg); if (d < bestDist) { bestDist = d; best = p; } }
        guide.setAttribute('x1', best.x); guide.setAttribute('x2', best.x);
        dot.setAttribute('cx', best.x); dot.setAttribute('cy', best.y);
        readout.textContent = `${best.lbl} · ${best.v}% (${best.cnt}/${totalH})`;
      };
      let scrubbing = false;
      svg.addEventListener('pointerdown', (e) => { scrubbing = true; selectAtClientX(e.clientX); });
      svg.addEventListener('pointermove', (e) => { if (scrubbing) selectAtClientX(e.clientX); });
      svg.addEventListener('pointerup', () => { scrubbing = false; });
      svg.addEventListener('pointercancel', () => { scrubbing = false; });
    }
    c.querySelectorAll('[data-eidx]').forEach((btn) => {
      btn.onclick = () => { const i = Number(btn.dataset.eidx); state.energy[i] = state.energy[i] >= 95 ? 40 : Math.min(100, state.energy[i] + 15); saveState(); render(); };
    });
  }

  // 2. HABITS & GOALS
  function renderHabits(c, stg) {
    const s = (i) => (stg ? `stagger" style="--i:${i}` : '');
    const doneH = state.habits.filter((h) => h.log[TODAY]).length;
    const totalH = state.habits.length;
    const vis = state.habitCat === 'All' ? state.habits : state.habits.filter((h) => h.category === state.habitCat);
    const cdDays = String(daysUntil(state.countdown.date)).padStart(2, '0');

    c.innerHTML = `
      <div class="stat-strip ${s(0)}">
        <div class="stat-tile"><span class="stat-tile-lbl">Done Today</span><span class="stat-tile-val tabular">${doneH}/${totalH}</span><span class="stat-tile-sub">Habits checked</span></div>
        <div class="stat-tile"><span class="stat-tile-lbl">Streak</span><span class="stat-tile-val tabular">🔥 ${overallStreak()}d</span><span class="stat-tile-sub">Keep going</span></div>
        <button type="button" id="topCdBtn" class="stat-tile"><span class="stat-tile-lbl">Countdown</span><span class="stat-tile-val tabular">${cdDays}d</span><span class="stat-tile-sub">${esc(state.countdown.title)}</span></button>
      </div>

      <section class="bento-card card-pad ${s(1)}">
        <div class="section-head">
          <div class="title-with-icon"><span class="chart-head-icon" style="color:var(--accent-2);background:color-mix(in srgb,var(--accent-2) 16%,transparent);">${ICONS.spark}</span><div><p class="eyebrow">Daily Rituals</p><h2>Habits</h2></div></div>
          <div class="btn-group">
            <button type="button" id="ideasBtn" class="btn-soft">💡 Ideas</button>
            <button type="button" id="addHabitBtn" class="btn-primary">+ New</button>
          </div>
        </div>
        <div class="seg-bar">
          ${['All', 'Health', 'Mind', 'Growth'].map((cat) => `<button type="button" class="seg-btn ${state.habitCat === cat ? 'active' : ''}" data-hcat="${cat}">${cat}</button>`).join('')}
        </div>
        <div class="habits-bento">
          ${vis.map((h) => {
            const done = !!h.log[TODAY], st = computeStreak(h), hc = CAT_COLORS[h.category] || 'var(--accent-2)';
            return `<button type="button" class="habit-card ${done ? 'done' : ''}" data-hid="${h.id}" style="--h-color:${hc};">
              <span class="habit-check-box">${done ? ICONS.check : ''}</span>
              <div class="habit-meta"><p class="habit-name">${esc(h.name)}</p><p class="habit-sub">${done ? 'Completed today · +10 XP' : esc(h.sub)}</p></div>
              <span class="habit-badge">${st > 0 ? `🔥 ${st}d` : h.category}</span>
              <span class="habit-bar-fill" style="width:${done ? '100%' : '0%'};"></span>
            </button>`;
          }).join('')}
        </div>
      </section>

      <section class="bento-card card-pad ${s(2)}">
        <div class="section-head">
          <div class="title-with-icon"><span class="chart-head-icon">${ICONS.target}</span><div><p class="eyebrow">Long-Term</p><h2>Goals</h2></div></div>
          <button type="button" id="addGoalBtn" class="btn-soft">+ Goal</button>
        </div>
        <div class="goal-stack">
          ${state.goals.map((g) => {
            const pct = g.target ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
            return `<div class="goal-card">
              <div class="goal-top">
                <div style="min-width:0"><p class="goal-title">${esc(g.title)}</p><p class="goal-sub tabular">${g.current} / ${g.target} ${esc(g.unit)} · ${pct}%</p></div>
                <button type="button" class="goal-inc-btn" data-ginc="${g.id}">+1</button>
              </div>
              <div class="goal-track"><div class="goal-fill" style="width:${pct}%;background:${g.color};"></div></div>
            </div>`;
          }).join('')}
        </div>
      </section>

      <section class="ticket-card ${s(3)}" id="editCdBtn" role="button" tabindex="0">
        <div><p class="eyebrow">Upcoming Event</p><p class="ticket-title">${esc(state.countdown.title)}</p><p class="ticket-date">${fmtDateNice(state.countdown.date)} ${fromKey(state.countdown.date).getFullYear()}</p></div>
        <div class="digit-group">${cdDays.split('').map((d) => `<span class="digit-box">${d}</span>`).join('')}<span class="digit-unit">days</span></div>
      </section>
    `;

    c.querySelector('#topCdBtn').onclick = openCountdownModal;
    c.querySelector('#editCdBtn').onclick = openCountdownModal;
    c.querySelector('#addHabitBtn').onclick = openHabitModal;
    c.querySelector('#ideasBtn').onclick = openIdeasModal;
    c.querySelector('#addGoalBtn').onclick = openGoalModal;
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
      b.onclick = (e) => { const g = state.goals.find((x) => x.id === b.dataset.ginc); if (g) { g.current = Math.min(g.target, g.current + 1); state.xp += 5; popXP(e.clientX, e.clientY, '+5 XP'); saveState(); render(); } };
    });
  }

  // 3. TODAY
  function renderToday(c, stg) {
    const s = (i) => (stg ? `stagger" style="--i:${i}` : '');
    const week = Array.from({ length: 7 }, (_, i) => addDays(getMonday(selectedDate), i));
    const names = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const allTasks = state.tasks.filter((t) => t.date === selectedDate);
    const blocks = state.blocks.filter((b) => b.date === selectedDate).sort((a, b) => a.start - b.start);
    const slotNow = currentSlot();

    c.innerHTML = `
      <section class="bento-card card-pad ${s(0)}">
        <div class="section-head"><h2>Today</h2><span class="muted">${fmtDateNice(selectedDate)}</span></div>
        <div class="week-strip">${week.map((d, i) => `<button type="button" class="week-day-pill ${d === selectedDate ? 'selected' : ''}" data-dpick="${d}"><span class="wd-name">${names[i]}</span><span class="wd-num">${fromKey(d).getDate()}</span></button>`).join('')}</div>
      </section>
      <div class="plan-grid">
        <div class="stack">
          <section class="bento-card card-pad ${s(1)}">
            <div class="pomo-row">
              <div><p class="eyebrow">${timerMode === 'focus' ? 'Deep Focus' : 'Short Break'}</p><div id="pomoVal" class="pomo-num tabular">${fmtTimer(timerSec)}</div></div>
              <div class="btn-group"><button type="button" id="pomoMode" class="btn-soft">${timerMode === 'focus' ? 'Break' : 'Focus'}</button><button type="button" id="pomoToggle" class="btn-primary">${timerId ? 'Pause' : 'Start'}</button></div>
            </div>
          </section>
          <section class="bento-card card-pad ${s(2)}">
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
                  <div class="swipe-bg" aria-hidden="true"><span class="swipe-bg-done">✓ Done</span><span class="swipe-bg-del">Delete ✕</span></div>
                  <div class="task-row" data-swipe-id="${t.id}">
                    <button type="button" data-ttog="${t.id}" class="check-circle ${t.done ? 'done' : ''}" aria-label="Toggle task">${t.done ? '✓' : ''}</button>
                    <span class="task-text ${t.done ? 'done' : ''}">${esc(t.text)}</span>
                    ${t.tag ? `<span class="tag-pill">${esc(t.tag)}</span>` : ''}
                    <button type="button" data-tdel="${t.id}" class="icon-x" aria-label="Delete task">×</button>
                  </div>
                </div>`).join('') : '<p class="muted" style="font-size:12px;">Open space</p>'}</div>`;
            }).join('')}
          </section>
          <section class="bento-card card-pad ${s(3)}">
            <div class="section-head"><h3>Daily Journal</h3><span id="noteHint" class="muted">Auto-saved</span></div>
            <textarea id="noteArea" rows="3" placeholder="Write freely..." class="input-base">${esc(state.notes[selectedDate] || '')}</textarea>
          </section>
        </div>
        <section class="bento-card card-pad ${s(2)}">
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
      <section class="bento-card card-pad ${s(0)}">
        <div class="section-head"><h2>${first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2><div class="btn-group"><button type="button" id="prevMo" class="btn-soft">Prev</button><button type="button" id="nextMo" class="btn-soft">Next</button></div></div>
        <div class="cal-weekdays">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d) => `<div>${d}</div>`).join('')}</div>
        <div class="cal-days">${cells.map((k) => k ? `<button type="button" class="cal-day ${k === selectedDate ? 'selected' : ''}" data-cday="${k}" style="${k === TODAY && k !== selectedDate ? 'border-color:var(--accent);' : ''}"><span class="tabular" style="font-size:13px;font-weight:${k === TODAY ? '700' : '500'};">${fromKey(k).getDate()}</span><span class="dot-row">${state.habits.some((h) => h.log[k]) ? '<span class="mini-dot" style="background:var(--accent-2);"></span>' : ''}${state.tasks.some((t) => t.date === k) ? '<span class="mini-dot" style="background:var(--accent);"></span>' : ''}</span></button>` : '<div></div>').join('')}</div>
      </section>
      <section class="bento-card card-pad ${s(1)}">
        <div class="section-head"><h3>${fmtDateNice(selectedDate)}</h3><button type="button" id="openDayBtn" class="btn-primary">Open Today</button></div>
        <p class="muted">${state.tasks.filter((t) => t.date === selectedDate).length} tasks · ${state.blocks.filter((b) => b.date === selectedDate).length} blocks · ${state.habits.filter((h) => h.log[selectedDate]).length}/${state.habits.length} habits</p>
      </section>
    `;
    c.querySelector('#prevMo').onclick = () => { calendarMonth = new Date(y, m - 1, 1); render(); };
    c.querySelector('#nextMo').onclick = () => { calendarMonth = new Date(y, m + 1, 1); render(); };
    c.querySelectorAll('[data-cday]').forEach((b) => { b.onclick = () => { selectedDate = b.dataset.cday; render(); }; });
    c.querySelector('#openDayBtn').onclick = () => { activeTab = 'today'; render(true); };
  }

  // 5. SETTINGS — Final locked look (Paper/Obsidian only, Cyan locked, Jakarta Sans, Crisp & Sharp, all graphics ON)
  function renderSettings(c, stg) {
    const s = (i) => (stg ? `stagger" style="--i:${i}` : '');
    c.innerHTML = `
      <section class="bento-card card-pad ${s(0)}">
        <div class="section-head"><h2>Appearance</h2><span class="muted">Cyan · Final look</span></div>
        <div class="theme-grid" style="grid-template-columns:repeat(2,minmax(0,1fr));">
          ${THEMES.map((t) => `<button type="button" class="theme-card ${settings.theme === t.id ? 'active' : ''}" data-theme-id="${t.id}">
            <div class="theme-preview" style="background:${t.meta};border-color:${t.id === 'paper' ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.12)'};"><i style="background:${FINAL_PRIMARY};"></i><i style="background:${FINAL_SECONDARY};"></i></div>
            <div><div class="theme-name">${t.name}</div><div class="theme-desc">${t.id === 'paper' ? 'Crisp light' : 'Carbon dark'}</div></div>
          </button>`).join('')}
        </div>
      </section>

      <section class="bento-card card-pad ${s(1)}">
        <div class="section-head">
          <div class="title-with-icon">
            <span class="chart-head-icon" style="color:var(--accent);background:color-mix(in srgb,var(--accent) 16%,transparent);">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            </span>
            <div><p class="eyebrow">${window.DayflowNative ? 'Android APK Native' : 'Web / PWA'}</p><h3>App Updates</h3></div>
          </div>
          <span class="scrub-readout tabular">v${esc(APP_VERSION)} · #${APP_BUILD}</span>
        </div>
        <p class="muted" id="updStatusMsg">${esc(updateState.msg)}</p>
        ${updateState.status === 'available' && updateState.latest ? `
          <div class="goal-card" style="border-color:color-mix(in srgb,var(--accent) 45%,transparent);background:color-mix(in srgb,var(--accent) 10%,var(--surface-2));">
            <div class="goal-top">
              <div><p class="goal-title">Dayflow v${esc(updateState.latest.version)} (Build ${esc(updateState.latest.build)})</p><p class="goal-sub">${esc(updateState.latest.notes || 'New features, fixes, and polish.')}</p></div>
            </div>
            <button type="button" id="installUpdBtn" class="btn-primary" style="width:100%;">Download &amp; Install APK</button>
          </div>
        ` : ''}
        <div class="btn-group">
          <button type="button" id="checkUpdBtn" class="btn-primary">${updateState.status === 'checking' ? 'Checking...' : 'Check for Updates'}</button>
          <button type="button" id="toggleUpdUrlBtn" class="btn-soft">Update URL</button>
        </div>
        <div id="updUrlWrap" class="hidden stack-sm" style="margin-top:4px;">
          <label class="field-label" for="updUrlInp">Update Manifest URL (version.json)</label>
          <input id="updUrlInp" type="url" class="input-base" value="${esc(getUpdateUrl())}" placeholder="https://.../version.json"/>
          <button type="button" id="saveUpdUrlBtn" class="btn-soft">Save URL</button>
        </div>
      </section>

      <section class="bento-card card-pad ${s(2)}">
        <div class="section-head"><h3>Profile &amp; Data</h3><button type="button" id="previewWelcomeBtn" class="btn-soft">Setup Wizard</button></div>
        <div class="btn-group">
          <button type="button" id="editProfBtn" class="btn-soft">Edit Name</button>
          <button type="button" id="exportBtn" class="btn-soft">Export JSON</button>
          <label class="btn-soft" style="display:inline-flex;align-items:center;cursor:pointer;">Import JSON<input id="importInp" type="file" accept="application/json" class="hidden"/></label>
          <button type="button" id="resetBtn" class="btn-soft" style="color:var(--danger);">Start Fresh</button>
        </div>
      </section>
    `;

    c.querySelectorAll('[data-theme-id]').forEach((b) => { b.onclick = () => { const t = THEMES.find((x) => x.id === b.dataset.themeId); if (!t) return; settings.theme = t.id; applySettings(); render(); showToast(`${t.name} theme`); }; });
    c.querySelector('#toggleUpdUrlBtn').onclick = () => { c.querySelector('#updUrlWrap').classList.toggle('hidden'); };
    c.querySelector('#saveUpdUrlBtn').onclick = () => { setUpdateUrl(c.querySelector('#updUrlInp').value.trim()); showToast('Update URL saved'); };
    c.querySelector('#checkUpdBtn').onclick = async () => {
      updateState = { status: 'checking', msg: 'Checking release server...', latest: null };
      render();
      try {
        const res = await fetch(`${getUpdateUrl()}?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const remoteBuild = Number(data.build || 0);
        if (remoteBuild > APP_BUILD && data.apkUrl) {
          updateState = { status: 'available', msg: 'New update ready to install!', latest: data };
          showToast(`Update v${data.version} available!`);
        } else {
          updateState = { status: 'latest', msg: `You're on the latest version (v${APP_VERSION}, #${APP_BUILD}).`, latest: null };
          showToast('Up to date');
        }
      } catch (err) {
        updateState = { status: 'error', msg: 'No published update found yet. Push to GitHub to publish dayflow-latest, or check your connection.', latest: null };
      }
      render();
    };
    const instBtn = c.querySelector('#installUpdBtn');
    if (instBtn && updateState.latest?.apkUrl) {
      instBtn.onclick = () => {
        const apkUrl = updateState.latest.apkUrl;
        if (window.DayflowNative && typeof window.DayflowNative.downloadAndInstallApk === 'function') {
          window.DayflowNative.downloadAndInstallApk(apkUrl);
          showToast('Downloading APK...');
        } else {
          window.open(apkUrl, '_blank', 'noopener');
          showToast('Opening APK download...');
        }
      };
    }
    c.querySelector('#previewWelcomeBtn').onclick = showWelcome;
    c.querySelector('#editProfBtn').onclick = openNameModal;
    c.querySelector('#exportBtn').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })); a.download = `dayflow-backup-${TODAY}.json`; a.click(); showToast('Backup exported'); };
    c.querySelector('#importInp').onchange = (e) => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (Array.isArray(d.habits)) { state = d; saveState(); render(); showToast('Imported'); } } catch { showToast('Invalid JSON'); } }; r.readAsText(f); };
    c.querySelector('#resetBtn').onclick = () => { try { localStorage.removeItem(WELCOME_KEY); } catch (e) {} state = seed(); selectedDate = TODAY; saveState(); showWelcome(); };
  }

  // Modals
  function openIdeasModal() {
    openModal(`<div class="section-head"><h3>Library of Ideas</h3><button type="button" id="closeM" class="icon-x" aria-label="Close">✕</button></div><p class="muted">Tap any habit to add it to your routine.</p><div class="stack-sm" style="max-height:55vh;overflow-y:auto;">${IDEAS_LIBRARY.map((it, i) => `<button type="button" class="qa-item" data-idea="${i}"><span>➕</span><div><div>${esc(it.name)}</div><div class="muted">${esc(it.sub)} · ${it.category}</div></div></button>`).join('')}</div>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelectorAll('[data-idea]').forEach((b) => { b.onclick = () => { const it = IDEAS_LIBRARY[Number(b.dataset.idea)]; state.habits.push({ id: uid(), name: it.name, sub: it.sub, category: it.category, pastel: it.pastel, log: {} }); saveState(); closeModal(); activeTab = 'habits'; render(true); showToast(`Added "${it.name}"`); }; });
    });
  }
  function openQuickAdd() {
    openModal(`<div class="section-head"><h3>Quick Add</h3><button type="button" id="closeM" class="icon-x" aria-label="Close">✕</button></div><div class="stack-sm"><button type="button" class="qa-item" id="qaH"><span>⚡</span><span>New Habit</span></button><button type="button" class="qa-item" id="qaT"><span>✓</span><span>New Task for Today</span></button><button type="button" class="qa-item" id="qaB"><span>◷</span><span>Schedule Time Block</span></button><button type="button" class="qa-item" id="qaG"><span>◎</span><span>New Goal</span></button><button type="button" class="qa-item" id="qaS"><span>🎨</span><span>Themes &amp; Graphics</span></button></div>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelector('#qaH').onclick = openHabitModal;
      m.querySelector('#qaT').onclick = () => { closeModal(); activeTab = 'today'; render(true); };
      m.querySelector('#qaB').onclick = () => openBlockModal(10);
      m.querySelector('#qaG').onclick = openGoalModal;
      m.querySelector('#qaS').onclick = () => { closeModal(); activeTab = 'settings'; render(true); };
    });
  }
  function openHabitModal() {
    openModal(`<div class="section-head"><h3>New Habit</h3><button type="button" id="closeM" class="icon-x" aria-label="Close">✕</button></div><form id="hForm" class="stack-sm"><div><label class="field-label">Name</label><input id="hName" required placeholder="e.g. Meditate 10 min" class="input-base"/></div><div class="form-row-2"><div><label class="field-label">Subtitle</label><input id="hSub" placeholder="Daily" class="input-base"/></div><div><label class="field-label">Category</label><select id="hCat" class="input-base"><option>Health</option><option>Mind</option><option>Growth</option></select></div></div><div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Create</button></div></div></form>`, (m) => {
      m.querySelector('#hName').focus(); m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#hForm').onsubmit = (e) => { e.preventDefault(); state.habits.push({ id: uid(), name: m.querySelector('#hName').value.trim(), sub: m.querySelector('#hSub').value.trim() || 'Daily', category: m.querySelector('#hCat').value, pastel: state.habits.length % 6, log: {} }); saveState(); closeModal(); activeTab = 'habits'; render(true); showToast('Habit created'); };
    });
  }
  function openBlockModal(hr) {
    openModal(`<div class="section-head"><h3>Time Block</h3><button type="button" id="closeM" class="icon-x" aria-label="Close">✕</button></div><form id="bForm" class="stack-sm"><div><label class="field-label">Title</label><input id="bTitle" required placeholder="e.g. Deep work" class="input-base"/></div><div class="form-row-2"><div><label class="field-label">Start</label><select id="bStart" class="input-base">${HOURS.flatMap((h) => [h, h + 0.5]).map((t) => `<option value="${t}" ${t === hr ? 'selected' : ''}>${Math.floor(t) % 12 || 12}:${t % 1 ? '30' : '00'} ${t >= 12 ? 'PM' : 'AM'}</option>`).join('')}</select></div><div><label class="field-label">Duration</label><select id="bDur" class="input-base">${[0.5,1,1.5,2,3].map((d) => `<option value="${d}" ${d === 1 ? 'selected' : ''}>${d} hr</option>`).join('')}</select></div></div><div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Save</button></div></div></form>`, (m) => {
      m.querySelector('#bTitle').focus(); m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#bForm').onsubmit = (e) => { e.preventDefault(); state.blocks.push({ id: uid(), date: selectedDate, title: m.querySelector('#bTitle').value.trim(), start: Number(m.querySelector('#bStart').value), duration: Number(m.querySelector('#bDur').value), done: false }); saveState(); closeModal(); activeTab = 'today'; render(true); showToast('Scheduled'); };
    });
  }
  function openGoalModal() {
    openModal(`<div class="section-head"><h3>New Goal</h3><button type="button" id="closeM" class="icon-x" aria-label="Close">✕</button></div><form id="gForm" class="stack-sm"><div><label class="field-label">Title</label><input id="gTitle" required placeholder="e.g. Read 12 books" class="input-base"/></div><div class="form-row-2"><div><label class="field-label">Target</label><input id="gTarget" type="number" min="1" value="12" class="input-base"/></div><div><label class="field-label">Unit</label><input id="gUnit" value="books" class="input-base"/></div></div><div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Add</button></div></div></form>`, (m) => {
      m.querySelector('#gTitle').focus(); m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#gForm').onsubmit = (e) => { e.preventDefault(); const cols = ['#36d399','#ff6b4a','#818cf8','#38bdf8','#f59e0b']; state.goals.push({ id: uid(), title: m.querySelector('#gTitle').value.trim(), current: 0, target: Number(m.querySelector('#gTarget').value) || 10, unit: m.querySelector('#gUnit').value.trim() || 'steps', color: cols[state.goals.length % cols.length] }); saveState(); closeModal(); render(); showToast('Goal added'); };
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
  document.getElementById('railLogoBtn').onclick = () => { activeTab = 'dashboard'; render(true); };
  document.getElementById('topLogoBtn').onclick = () => { activeTab = 'dashboard'; render(true); };
  document.getElementById('railAddBtn').onclick = openQuickAdd;
  document.getElementById('fabBtn').onclick = openQuickAdd;

  render(true);
})();
