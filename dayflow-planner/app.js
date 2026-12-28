(function () {
  const STORAGE_KEY = 'dayflow_personal_v1';
  const BACKUP_KEY = 'dayflow_personal_v1_backup';
  const SETTINGS_KEY = 'dayflow_final_settings_v1';
  const WELCOME_KEY = 'dayflow_personal_onboarded_v1';
  const UPDATE_URL_KEY = 'dayflow_update_url';
  const DEFAULT_UPDATE_URL = 'https://github.com/mihir9855/Google-Antigrqavity-All-Apps-data-/releases/download/dayflow-latest/version.json';
  const SCHEMA_VERSION = 2;

  const APP_VERSION = (window.DayflowNative && typeof window.DayflowNative.getVersionName === 'function')
    ? window.DayflowNative.getVersionName()
    : '2.3.0';
  const APP_BUILD = (window.DayflowNative && typeof window.DayflowNative.getVersionCode === 'function')
    ? Number(window.DayflowNative.getVersionCode()) || 8
    : 8;
  if (window.DayflowNative) {
    document.documentElement.setAttribute('data-native', 'android');
  }

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DAY_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const CAT_VARS = { Health: 'var(--cat-health)', Mind: 'var(--cat-mind)', Growth: 'var(--cat-growth)' };
  const MOOD_META = [
    { val: 1, face: '😣', label: 'Low' },
    { val: 2, face: '😕', label: 'Tense' },
    { val: 3, face: '😐', label: 'Okay' },
    { val: 4, face: '🙂', label: 'Good' },
    { val: 5, face: '😌', label: 'Calm' },
  ];
  const TAB_TITLES = {
    home: 'Home',
    insights: 'Insights',
    habits: 'Habits',
    today: 'Today',
    plan: 'Plan',
    settings: 'Settings',
  };

  const GOAL_PRESETS = [
    { id: 'stress',   icon: '🧘', label: 'Stress-free mind',      area: 'mind' },
    { id: 'health',   icon: '💪', label: 'Good physical health',  area: 'health' },
    { id: 'learning', icon: '📚', label: 'Learning new things',   area: 'growth' },
    { id: 'family',   icon: '👨‍👩‍👧', label: 'Good family time',    area: 'mind' },
    { id: 'workshop', icon: '🛠️', label: 'New workshop in 2027',  area: 'creative' },
  ];

  const HABIT_LIBRARY = [
    { name: '5-minute stress reset',   sub: 'Slow breathing',          category: 'Mind',   goalUnitAmount: 5,  unit: 'min',      scheduleType: 'weekdays', weekdays: [0,1,2,3,4,5,6] },
    { name: 'Phone-free dinner',       sub: 'Present with family',     category: 'Mind',   goalUnitAmount: 1,  unit: 'dinners',  scheduleType: 'weekdays', weekdays: [0,1,2,3,4,5,6] },
    { name: 'Morning walk or workout', sub: '30 min movement',         category: 'Health', goalUnitAmount: 1,  unit: 'sessions', scheduleType: 'weekly',   weeklyTarget: 4 },
    { name: 'Drink 8 glasses water',   sub: 'Stay hydrated',           category: 'Health', goalUnitAmount: 8,  unit: 'glasses',  scheduleType: 'weekdays', weekdays: [0,1,2,3,4,5,6] },
    { name: 'Read 20 pages',           sub: 'Daily learning',          category: 'Growth', goalUnitAmount: 20, unit: 'pages',    scheduleType: 'weekdays', weekdays: [0,1,2,3,4,5,6] },
    { name: 'Learn 1 new skill',       sub: '30 min focused study',    category: 'Growth', goalUnitAmount: 30, unit: 'min',      scheduleType: 'weekly',   weeklyTarget: 3 },
    { name: 'Workshop progress step',  sub: '1 task for the workshop', category: 'Growth', goalUnitAmount: 1,  unit: 'steps',    scheduleType: 'weekly',   weeklyTarget: 3 },
    { name: 'Lights-out wind down',    sub: 'Screens off 30 min early',category: 'Health', goalUnitAmount: 1,  unit: 'nights',   scheduleType: 'weekdays', weekdays: [0,1,2,3,4,5,6] },
  ];

  const LIFE_AREAS = [
    { key: 'health',   label: 'Health',   color: 'var(--cat-health)' },
    { key: 'mind',     label: 'Mind',     color: 'var(--cat-mind)' },
    { key: 'growth',   label: 'Growth',   color: 'var(--cat-growth)' },
    { key: 'family',   label: 'Family',   color: 'var(--accent-2)' },
    { key: 'workshop', label: 'Workshop', color: 'var(--accent)' },
  ];

  const HOURS = Array.from({ length: 18 }, (_, i) => i + 6);

  /* ── Date Helpers ── */
  function toKey(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  function fromKey(k) { const [y, m, d] = String(k || '').split('-').map(Number); return new Date(y || 2026, (m || 1) - 1, d || 1); }
  function addDays(k, n) { const dt = fromKey(k); dt.setDate(dt.getDate() + n); return toKey(dt); }
  function getMonday(k) { const dt = fromKey(k); dt.setDate(dt.getDate() + (dt.getDay() === 0 ? -6 : 1 - dt.getDay())); return toKey(dt); }
  function fmtDateNice(k) { return fromKey(k).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }); }
  function fmtDateLong(k) { return fromKey(k).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }); }
  function fmtHour(h) { return `${h % 12 || 12}:00 ${h >= 12 ? 'PM' : 'AM'}`; }
  function fmtRange(s, dur) {
    const f = (v) => { const hh = Math.floor(v), mm = Math.round((v - hh) * 60); return `${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${hh >= 12 && hh < 24 ? 'PM' : 'AM'}`; };
    return `${f(s)} – ${f(s + dur)}`;
  }
  function fmtTimer(s) { const v = Math.max(0, Math.floor(s)); return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`; }
  function daysUntil(k) { return Math.max(0, Math.round((fromKey(k) - fromKey(TODAY)) / 86400000)); }
  function isLastDayOfMonth(k) { const dt = fromKey(k); return new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate() === dt.getDate(); }
  function uid() { return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4); }
  function esc(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }
  function greeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
  function currentSlot() { const h = new Date().getHours(); return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'; }
  function timeToMinutes(hhmm) { if (!hhmm || !hhmm.includes(':')) return null; const [h, m] = hhmm.split(':').map(Number); return h * 60 + (m || 0); }

  const TODAY = toKey(new Date());

  /* ── Settings & Theme (Respects OS Dark/Light on first load) ── */
  function loadSettings() {
    const prefersDark = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const def = { theme: prefersDark ? 'obsidian' : 'paper', calm: false };
    try {
      const p = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
      if (p) {
        return {
          theme: (p.theme === 'obsidian' || p.theme === 'paper') ? p.theme : def.theme,
          calm: Boolean(p.calm),
        };
      }
    } catch (e) {}
    return def;
  }
  let settings = loadSettings();

  function applySettings() {
    const root = document.documentElement;
    root.setAttribute('data-theme', settings.theme);
    root.setAttribute('data-calm', settings.calm ? 'true' : 'false');
    const meta = document.getElementById('themeColorMeta');
    if (meta) meta.setAttribute('content', settings.theme === 'obsidian' ? '#080c12' : '#f6f4ef');
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {}
  }
  applySettings();

  function getUpdateUrl() {
    try { return localStorage.getItem(UPDATE_URL_KEY) || DEFAULT_UPDATE_URL; } catch (e) { return DEFAULT_UPDATE_URL; }
  }
  function setUpdateUrl(u) {
    try { localStorage.setItem(UPDATE_URL_KEY, u || DEFAULT_UPDATE_URL); } catch (e) {}
  }

  /* ── State: Default, Migrate, Load, Save, Auto-Backup ── */
  function defaultWorkshop() {
    return {
      title: 'New Workshop 2027',
      openingDate: '2027-09-01',
      phases: [
        { id: 'ph_plan',  name: 'Planning',  deadline: '2027-02-28', milestones: ['Sketch floor layout', 'Finalize tool list'], checklist: [{ id: uid(), text: 'Pick location & budget outline', done: false }] },
        { id: 'ph_setup', name: 'Setup',     deadline: '2027-05-15', milestones: ['Electrical & lighting', 'Storage benches'], checklist: [{ id: uid(), text: 'Arrange workbenches', done: false }] },
        { id: 'ph_equip', name: 'Equipment', deadline: '2027-07-31', milestones: ['Core tools installed', 'Safety checks'], checklist: [{ id: uid(), text: 'Install core equipment', done: false }] },
        { id: 'ph_open',  name: 'Opening',   deadline: '2027-09-01', milestones: ['Soft launch', 'First project built'], checklist: [{ id: uid(), text: 'Invite family for opening day', done: false }] },
      ],
    };
  }

  function defaultState() {
    return {
      schemaVersion: SCHEMA_VERSION,
      userName: 'Friend',
      visionQuote: 'Calm mind, strong body, steady progress.',
      xp: 0,
      habitCat: 'All',
      countdown: { title: 'Workshop Opening', date: '2027-09-01' },
      energy: [3, 3, 3, 3, 3, 3, 3], // 1–5 scale, Mon–Sun
      balance: { health: 50, mind: 50, growth: 50, family: 50, workshop: 50 },
      habits: [],
      goals: [],
      tasks: [],
      blocks: [
        { id: 'fam_weekly', date: TODAY, title: 'Family time', start: 19, duration: 1.5, done: false, protected: true, recurringWeekly: true, weekday: 0 },
      ],
      notes: {},
      moods: {},
      sleep: {},
      learningLog: [],
      workshop: defaultWorkshop(),
      familyMoments: [],
      reviews: [],
      timer: { mode: 'focus', focusMinutes: 25, breakMinutes: 5, durationSec: 25 * 60, remainingSec: 25 * 60, running: false, endAt: null, linkedGoalId: '' },
      reminders: { morningEnabled: false, morningTime: '08:00', eveningEnabled: false, eveningTime: '20:30', focusAlert: true, streakNudge: false },
      lastBackupDate: '',
    };
  }

  function migrateState(raw) {
    const def = defaultState();
    const s = (raw && typeof raw === 'object') ? { ...def, ...raw } : def;

    s.habits = Array.isArray(s.habits) ? s.habits.map((h) => ({
      scheduleType: 'weekdays',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      weeklyTarget: 3,
      goalUnitAmount: 1,
      restDays: {},
      freezesUsed: [],
      log: {},
      ...h,
    })) : [];

    s.goals = Array.isArray(s.goals) ? s.goals.map((g) => ({
      deadline: '2027-12-31',
      milestones: [
        { q: 'Q1', text: 'Build foundation', done: false },
        { q: 'Q2', text: 'Hit halfway mark', done: false },
        { q: 'Q3', text: 'Stay consistent', done: false },
        { q: 'Q4', text: 'Complete goal', done: false },
      ],
      linkedHabitIds: [],
      archived: false,
      ...g,
    })) : [];

    s.tasks = Array.isArray(s.tasks) ? s.tasks : [];
    s.blocks = Array.isArray(s.blocks) ? s.blocks : def.blocks;
    s.notes = (s.notes && typeof s.notes === 'object') ? s.notes : {};
    s.moods = (s.moods && typeof s.moods === 'object') ? s.moods : {};
    s.sleep = (s.sleep && typeof s.sleep === 'object') ? s.sleep : {};
    s.learningLog = Array.isArray(s.learningLog) ? s.learningLog : [];
    s.workshop = (s.workshop && Array.isArray(s.workshop.phases)) ? s.workshop : def.workshop;
    s.familyMoments = Array.isArray(s.familyMoments) ? s.familyMoments : [];
    s.reviews = Array.isArray(s.reviews) ? s.reviews : [];
    s.timer = { ...def.timer, ...(s.timer || {}) };
    s.reminders = { ...def.reminders, ...(s.reminders || {}) };

    // Convert old 0–100 energy values cleanly to 1–5 scale without data loss
    if (!Array.isArray(s.energy) || s.energy.length !== 7) {
      s.energy = [3, 3, 3, 3, 3, 3, 3];
    } else if (s.energy.some((v) => v > 5)) {
      s.energy = s.energy.map((v) => Math.max(1, Math.min(5, Math.round(v / 20))));
    }

    s.balance = { ...def.balance, ...(s.balance || {}) };
    s.schemaVersion = SCHEMA_VERSION;
    return s;
  }

  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (raw) {
        const migrated = migrateState(raw);
        if ((raw.schemaVersion || 1) < SCHEMA_VERSION) {
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated)); } catch (e) {}
        }
        return migrated;
      }
    } catch (e) {}
    const fresh = defaultState();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh)); } catch (e) {}
    return fresh;
  }

  function autoBackupIfNeeded() {
    if (state.lastBackupDate === TODAY) return;
    state.lastBackupDate = TODAY;
    try { localStorage.setItem(BACKUP_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function saveState() {
    autoBackupIfNeeded();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  let state = loadState();
  autoBackupIfNeeded();

  let activeTab = 'home';
  const tabHistory = [];
  function setTab(nextTab) {
    if (nextTab === activeTab) return;
    tabHistory.push(activeTab);
    if (tabHistory.length > 20) tabHistory.shift();
    activeTab = nextTab;
    render();
  }
  let selectedDate = TODAY;
  let planView = 'month'; // 'month' | 'workshop' | 'family'
  let calendarMonth = new Date(fromKey(TODAY).getFullYear(), fromKey(TODAY).getMonth(), 1);
  let updateState = { status: 'idle', msg: 'Ready to check for updates', latest: null };
  let settingsAdvOpen = false;
  let timerInterval = null;
  let timerFinishedShown = false;

  /* ── Streak & Goal Progress Logic ── */
  function isHabitScheduled(h, dateKey) {
    if (h.scheduleType === 'weekly') return true;
    const days = Array.isArray(h.weekdays) && h.weekdays.length ? h.weekdays : [0,1,2,3,4,5,6];
    return days.includes(fromKey(dateKey).getDay());
  }

  // Computes habit streak honoring rest days, scheduled weekdays, weekly targets, and 1 weekly freeze.
  function computeHabitStreak(h) {
    if (h.scheduleType === 'weekly') {
      const target = Math.max(1, Number(h.weeklyTarget) || 3);
      let streak = 0;
      let mon = getMonday(TODAY);
      for (let w = 0; w < 52; w++) {
        let count = 0;
        let hasRest = false;
        for (let i = 0; i < 7; i++) {
          const d = addDays(mon, i);
          if (h.log && h.log[d]) count++;
          if (h.restDays && h.restDays[d]) hasRest = true;
        }
        const frozen = Array.isArray(h.freezesUsed) && h.freezesUsed.includes(mon);
        if (count >= target || (frozen && count > 0) || (w === 0 && count > 0)) {
          streak += count;
        } else if (w === 0 && (count === 0 || hasRest)) {
          // Current week still in progress; continue checking prior weeks
        } else if (frozen) {
          // Freeze protects the streak week
        } else {
          break;
        }
        mon = addDays(mon, -7);
      }
      return streak;
    }

    let s = 0;
    let cursor = (h.log && h.log[TODAY]) ? TODAY : addDays(TODAY, -1);
    for (let i = 0; i < 365; i++) {
      const done = Boolean(h.log && h.log[cursor]);
      const rest = Boolean(h.restDays && h.restDays[cursor]);
      const scheduled = isHabitScheduled(h, cursor);
      const mon = getMonday(cursor);
      const frozen = Array.isArray(h.freezesUsed) && h.freezesUsed.includes(mon);
      if (done) {
        s++;
      } else if (rest || !scheduled || frozen) {
        // Rest day, non-scheduled weekday, or weekly freeze does not break streak
      } else {
        break;
      }
      cursor = addDays(cursor, -1);
    }
    return s;
  }

  function computeBestStreak(h) {
    let best = 0, run = 0;
    for (let i = 180; i >= 0; i--) {
      const d = addDays(TODAY, -i);
      if (h.log && h.log[d]) { run++; if (run > best) best = run; }
      else if ((h.restDays && h.restDays[d]) || !isHabitScheduled(h, d)) { /* keep run */ }
      else { run = 0; }
    }
    return Math.max(best, computeHabitStreak(h));
  }

  function completionRate30(h) {
    let due = 0, done = 0;
    for (let i = 0; i < 30; i++) {
      const d = addDays(TODAY, -i);
      if (h.restDays && h.restDays[d]) continue;
      if (h.scheduleType === 'weekly' || isHabitScheduled(h, d)) {
        due++;
        if (h.log && h.log[d]) done++;
      }
    }
    if (h.scheduleType === 'weekly') {
      const expected = Math.max(1, Math.round((Number(h.weeklyTarget) || 3) * (30 / 7)));
      return Math.min(100, Math.round((done / expected) * 100));
    }
    return due ? Math.round((done / due) * 100) : 0;
  }

  function weekCount(h, dateKey) {
    const mon = getMonday(dateKey);
    let n = 0;
    for (let i = 0; i < 7; i++) if (h.log && h.log[addDays(mon, i)]) n++;
    return n;
  }
  // Due today: scheduled daily habits, or weekly habits whose weekly target is still open. Done habits stay counted.
  function isDueToday(h) {
    if (h.log && h.log[TODAY]) return true;
    if (h.restDays && h.restDays[TODAY]) return false;
    if (h.scheduleType === 'weekly') return weekCount(h, TODAY) < (Number(h.weeklyTarget) || 3);
    return isHabitScheduled(h, TODAY);
  }
  // A day keeps the overall streak if a habit was done, or if every due daily habit was a rest day or unscheduled.
  function dayKeepsStreak(dateKey) {
    if (state.habits.some((h) => h.log && h.log[dateKey])) return true;
    const due = state.habits.filter((h) => h.scheduleType !== 'weekly' && !(h.restDays && h.restDays[dateKey]) && isHabitScheduled(h, dateKey));
    return due.length === 0 && state.habits.some((h) => h.scheduleType !== 'weekly');
  }
  function overallStreak() {
    let s = 0;
    let c = state.habits.some((h) => h.log && h.log[TODAY]) ? TODAY : addDays(TODAY, -1);
    for (let i = 0; i < 365; i++) {
      if (dayKeepsStreak(c)) s++;
      else break;
      c = addDays(c, -1);
    }
    return s;
  }
  function syncNativeWidget() {
    if (window.DayflowNative && typeof window.DayflowNative.updateWidget === 'function') {
      try {
        const due = state.habits.filter(isDueToday);
        const done = due.filter((h) => h.log && h.log[TODAY]).length;
        const next = findNextUp();
        window.DayflowNative.updateWidget(done, due.length, overallStreak(), next ? next.title : 'All caught up');
      } catch (e) {}
    }
  }

  function applyLinkedGoals(habit, deltaSign) {
    const amt = Number(habit.goalUnitAmount) || 1;
    let changed = 0;
    state.goals.forEach((g) => {
      if (g.archived) return;
      if (Array.isArray(g.linkedHabitIds) && g.linkedHabitIds.includes(habit.id)) {
        g.current = Math.max(0, Math.min(g.target, g.current + deltaSign * amt));
        changed++;
      }
    });
    return changed;
  }

  function toggleHabit(habitId, dateKey, animateRow) {
    const h = state.habits.find((x) => x.id === habitId);
    if (!h) return;
    h.log = h.log || {};
    const was = Boolean(h.log[dateKey]);
    h.log[dateKey] = !was;
    if (!was) {
      state.xp = (state.xp || 0) + 10;
      const linked = applyLinkedGoals(h, 1);
      showToast(linked ? `Done! ${linked} linked goal updated.` : 'Habit done');
    } else {
      state.xp = Math.max(0, (state.xp || 0) - 10);
      applyLinkedGoals(h, -1);
    }
    saveState();
    render();
    if (animateRow && !was && !settings.calm) {
      const el = document.querySelector(`[data-hrow="${habitId}"]`);
      if (el) {
        el.classList.add('card-pulse');
        const btn = el.querySelector('.habit-toggle-btn');
        if (btn) btn.classList.add('check-pop');
      }
    }
  }

  function blocksForDate(dateKey) {
    const dt = fromKey(dateKey);
    const dow = dt.getDay();
    const dom = dt.getDate();
    return state.blocks
      .filter((b) => {
        if (b.date === dateKey) return true;
        if (b.repeat === 'daily' && b.date <= dateKey) return true;
        if ((b.repeat === 'weekly' || b.recurringWeekly) && (b.weekday ?? fromKey(b.date).getDay()) === dow) return true;
        if (b.repeat === 'monthly' && fromKey(b.date).getDate() === dom && b.date <= dateKey) return true;
        return false;
      })
      .sort((a, b) => a.start - b.start);
  }

  function hasProtectedOverlap(dateKey, start, duration) {
    const end = start + duration;
    return blocksForDate(dateKey).find((b) => b.protected && start < (b.start + b.duration) && end > b.start);
  }

  /* ── Persistent Pomodoro Timer ── */
  function getTimerRemainingSec() {
    const t = state.timer;
    if (t.running && t.endAt) {
      return Math.max(0, Math.ceil((t.endAt - Date.now()) / 1000));
    }
    return Math.max(0, Number(t.remainingSec) || t.durationSec);
  }

  function syncTimerTick() {
    const t = state.timer;
    if (!t.running || !t.endAt) return;
    const rem = getTimerRemainingSec();
    const el = document.getElementById('pomoVal');
    if (el) el.textContent = fmtTimer(rem);
    const arc = document.getElementById('pomoArc');
    if (arc && t.durationSec > 0) {
      const circ = 2 * Math.PI * 72;
      arc.setAttribute('stroke-dashoffset', String(circ * (1 - rem / t.durationSec)));
    }
    if (rem <= 0 && !timerFinishedShown) {
      timerFinishedShown = true;
      t.running = false;
      t.endAt = null;
      t.remainingSec = t.durationSec;
      saveState();
      if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
      triggerFocusAlert(t.mode === 'focus' ? 'Focus session complete!' : 'Break finished — ready to focus?');
      if (activeTab === 'today') render();
      if (t.mode === 'focus') openFocusCompleteModal(Math.round(t.durationSec / 60));
      else showToast('Break finished');
    }
  }

  function triggerFocusAlert(body) {
    if (!state.reminders || state.reminders.focusAlert === false) return;
    try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch (e) {}
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        const ctx = new AC();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine'; osc.frequency.value = 528;
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(); osc.stop(ctx.currentTime + 0.45);
      }
    } catch (e) {}
    if (window.DayflowNative && typeof window.DayflowNative.showNotification === 'function') {
      try { window.DayflowNative.showNotification('Dayflow', body); } catch (e) {}
      return;
    }
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification('Dayflow', { body }); } catch (e) {}
    }
  }

  function ensureTimerLoop() {
    if (state.timer.running && !timerInterval) {
      timerFinishedShown = false;
      timerInterval = setInterval(syncTimerTick, 500);
    } else if (!state.timer.running && timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  /* ── UI Feedback & Modal ── */
  function showToast(msg, onUndo) {
    const el = document.getElementById('toast');
    if (!el) return;
    if (onUndo) {
      el.innerHTML = `<span>${esc(msg)}</span><button type="button" class="toast-undo" id="toastUndoBtn">Undo</button>`;
      el.querySelector('#toastUndoBtn').onclick = () => { el.classList.add('hidden'); onUndo(); };
    } else {
      el.textContent = msg;
    }
    el.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('hidden'), onUndo ? 4000 : 2200);
  }

  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalCard = document.getElementById('modalCard');

  function openModal(html, onMount) {
    modalCard.innerHTML = `<div class="sheet-drag-zone" aria-hidden="true"><div class="sheet-handle"></div></div>${html}`;
    modalBackdrop.classList.remove('hidden');
    if (onMount) onMount(modalCard);
  }
  function closeModal() {
    modalBackdrop.classList.add('hidden');
    modalCard.innerHTML = '';
  }
  modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modalBackdrop.classList.contains('hidden')) closeModal(); });

  /* ── SVG Charts ── */
  function ringSvg(pct, size = 96, color = 'var(--accent)', stroke = 8) {
    const r = (size - stroke - 4) / 2, circ = 2 * Math.PI * r;
    const off = circ * (1 - Math.min(1, Math.max(0, pct) / 100));
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg);flex-shrink:0;" aria-hidden="true">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--surface-soft)" stroke-width="${stroke}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${off}" class="svg-glow"/>
    </svg>`;
  }

  function weeklyCurveSvg(values, labels, counts) {
    const W = 540, H = 200, padL = 48, padR = 24, padT = 24, padB = 34;
    const gW = W - padL - padR, gH = H - padT - padB;
    const pts = values.map((v, i) => ({ x: padL + (i / (values.length - 1)) * gW, y: padT + gH - (v / 100) * gH, v, lbl: labels[i], cnt: counts[i] }));
    const linePath = pts.reduce((acc, p, i) => {
      if (i === 0) return `M${p.x},${p.y}`;
      const prev = pts[i - 1], cx = (prev.x + p.x) / 2;
      return `${acc} C${cx},${prev.y} ${cx},${p.y} ${p.x},${p.y}`;
    }, '');
    const areaPath = `${linePath} L${pts[pts.length - 1].x},${padT + gH} L${pts[0].x},${padT + gH} Z`;
    const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => {
      const y = padT + gH * (1 - f);
      return `<line x1="${padL - 4}" y1="${y}" x2="${W - padR + 4}" y2="${y}" stroke="var(--border)" stroke-dasharray="${f === 0 ? '' : '3 5'}"/>
              <text x="${padL - 10}" y="${y + 4}" text-anchor="end" font-size="11" fill="var(--text-soft)">${Math.round(f * 100)}%</text>`;
    }).join('');
    const last = pts[pts.length - 1];
    return {
      pts, W,
      svg: `<svg id="trendSvg" viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="Weekly completion curve">
        <defs><linearGradient id="dfArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--accent)" stop-opacity="0.32"/><stop offset="100%" stop-color="var(--accent)" stop-opacity="0.02"/></linearGradient></defs>
        ${grid}
        <path d="${areaPath}" fill="url(#dfArea)"/>
        <path d="${linePath}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" class="svg-glow"/>
        <line id="scrubGuide" x1="${last.x}" y1="${padT}" x2="${last.x}" y2="${padT + gH}" stroke="var(--accent-2)" stroke-width="1.5" stroke-dasharray="3 3"/>
        <circle id="scrubDot" cx="${last.x}" cy="${last.y}" r="8" fill="var(--accent-2)" opacity="0.28"/>
        ${pts.map((p, i) => {
          const anchor = i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle';
          return `<circle cx="${p.x}" cy="${p.y}" r="4.5" fill="var(--surface)" stroke="var(--accent)" stroke-width="2.5"/>
                  <text x="${p.x}" y="${p.y - 10}" text-anchor="${anchor}" font-size="11" font-weight="700" fill="var(--text)">${p.v}%</text>
                  <text x="${p.x}" y="${H - 10}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text-muted)">${p.lbl}</text>`;
        }).join('')}
      </svg>`,
    };
  }

  function donutCategorySvg() {
    const cats = ['Health', 'Mind', 'Growth'];
    const colors = [CAT_VARS.Health, CAT_VARS.Mind, CAT_VARS.Growth];
    const counts = cats.map((cat) => state.habits.filter((h) => h.category === cat).length);
    const total = counts.reduce((a, b) => a + b, 0);
    if (!total) return `<p class="muted">No habits yet. Add habits to see category balance.</p>`;
    const size = 140, r = 50, cx = 70, cy = 70, circ = 2 * Math.PI * r;
    let off = 0;
    const segs = counts.map((cnt, i) => {
      const dash = (cnt / total) * circ;
      const seg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${colors[i]}" stroke-width="16" stroke-dasharray="${dash} ${circ}" stroke-dashoffset="${-off}"/>`;
      off += dash;
      return seg;
    }).join('');
    return `<div class="donut-layout">
      <div class="ring-box">
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg);" aria-hidden="true">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--surface-soft)" stroke-width="16"/>${segs}
        </svg>
        <div class="ring-center"><span>${total}</span><span class="ring-sub">habits</span></div>
      </div>
      <div class="donut-legend">
        ${cats.map((cat, i) => `<div><div class="dl-row"><span class="dl-left"><span class="dl-dot" style="background:${colors[i]};"></span>${cat}</span><strong class="tabular">${counts[i]} (${Math.round((counts[i] / total) * 100)}%)</strong></div></div>`).join('')}
      </div>
    </div>`;
  }

  function moodTrendSvg() {
    const days = Array.from({ length: 30 }, (_, i) => addDays(TODAY, i - 29));
    const entries = days.map((d, i) => ({ d, i, v: state.moods[d] ? Number(state.moods[d].score) : null })).filter((x) => x.v !== null);
    if (entries.length < 2) return `<p class="muted">Log your mood for 2+ days on Home to see your 30-day trend.</p>`;
    const W = 520, H = 130, padL = 32, padR = 16, padT = 16, padB = 22;
    const gW = W - padL - padR, gH = H - padT - padB;
    const xy = entries.map((e) => [padL + (e.i / 29) * gW, padT + gH - ((e.v - 1) / 4) * gH, e.v]);
    const path = xy.map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const grid = [1, 3, 5].map((lv) => {
      const y = padT + gH - ((lv - 1) / 4) * gH;
      return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border)" stroke-dasharray="3 4"/><text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="var(--text-soft)">${lv}</text>`;
    }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="30-day mood trend">${grid}<path d="${path}" fill="none" stroke="var(--cat-mind)" stroke-width="2.5" stroke-linecap="round"/>${xy.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="var(--surface)" stroke="var(--cat-mind)" stroke-width="2"/>`).join('')}</svg>`;
  }

  function sleepConsistencySvg() {
    const days = Array.from({ length: 14 }, (_, i) => addDays(TODAY, i - 13));
    const logged = days.map((d, i) => ({ d, i, s: state.sleep[d] })).filter((x) => x.s && x.s.bedtime && x.s.wakeTime);
    if (!logged.length) return `<p class="muted">Log bedtime and wake time on Today to see your 14-day sleep consistency.</p>`;
    const W = 520, H = 140, padL = 42, padR = 12, padT = 12, padB = 22;
    const gW = W - padL - padR, gH = H - padT - padB;
    const normBed = (m) => (m >= 18 * 60 ? m - 18 * 60 : m + 6 * 60); // 18:00 = 0, 12:00 next day = 1080
    const maxSpan = 1080;
    const bars = logged.map((x) => {
      const b = normBed(timeToMinutes(x.s.bedtime) ?? 23 * 60);
      const w = normBed(timeToMinutes(x.s.wakeTime) ?? 7 * 60);
      const xPos = padL + (x.i / 13) * gW - 8;
      const yTop = padT + (Math.min(b, maxSpan) / maxSpan) * gH;
      const yBot = padT + (Math.min(Math.max(w, b + 60), maxSpan) / maxSpan) * gH;
      return `<rect x="${xPos}" y="${yTop}" width="16" height="${Math.max(6, yBot - yTop)}" rx="4" fill="var(--cat-health)"/>`;
    }).join('');
    const labels = [0, 6, 12].map((hr) => {
      const y = padT + ((hr * 60) / maxSpan) * gH;
      const txt = hr === 0 ? '6PM' : hr === 6 ? '12AM' : '6AM';
      return `<text x="${padL - 6}" y="${y + 4}" text-anchor="end" font-size="11" fill="var(--text-soft)">${txt}</text><line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border)" stroke-dasharray="3 4"/>`;
    }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="14-day sleep consistency">${labels}${bars}</svg>`;
  }

  function radarBalanceSvg() {
    const cx = 100, cy = 102, maxR = 64, n = LIFE_AREAS.length;
    const pt = (i, r) => { const a = (i * 2 * Math.PI) / n - Math.PI / 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    const grids = [0.5, 1].map((f) => `<polygon points="${LIFE_AREAS.map((_, i) => pt(i, maxR * f).join(',')).join(' ')}" fill="none" stroke="var(--border)" stroke-dasharray="${f === 1 ? '' : '3 4'}"/>`).join('');
    const vals = LIFE_AREAS.map((a, i) => pt(i, ((state.balance[a.key] || 50) / 100) * maxR));
    const labels = LIFE_AREAS.map((a, i) => { const [x, y] = pt(i, maxR + 22); return `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text-muted)">${a.label}</text>`; }).join('');
    return `<svg viewBox="-38 -10 276 220" style="width:100%;max-width:268px;height:auto;margin:0 auto;display:block;">
      ${grids}
      <polygon points="${vals.map((p) => p.join(',')).join(' ')}" fill="var(--accent)" fill-opacity="0.20" stroke="var(--accent)" stroke-width="2.4"/>
      ${vals.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4" fill="var(--surface)" stroke="${LIFE_AREAS[i].color}" stroke-width="2.2"/>`).join('')}
      ${labels}
    </svg>`;
  }

  /* ── 3-Step Onboarding Wizard ── */
  const welcomeEl = document.getElementById('welcomeScreen');
  const onboardCard = document.getElementById('onboardCard');
  let obStep = 0;
  let obData = { name: '', goals: ['health', 'stress', 'learning'], customGoal: '', pace: 5 };

  function buildPersonalApp(ans) {
    const nm = (ans.name || '').trim() || 'Friend';
    const picked = ans.goals.length ? ans.goals : ['health', 'stress'];
    const pace = Number(ans.pace) || 5;
    const habitTemplates = {
      stress:   [HABIT_LIBRARY[0], HABIT_LIBRARY[1]],
      health:   [HABIT_LIBRARY[2], HABIT_LIBRARY[3], HABIT_LIBRARY[7]],
      learning: [HABIT_LIBRARY[4], HABIT_LIBRARY[5]],
      family:   [HABIT_LIBRARY[1]],
      workshop: [HABIT_LIBRARY[6]],
    };
    const seen = new Set();
    const chosen = [];
    picked.forEach((id) => (habitTemplates[id] || []).forEach((h) => {
      if (!seen.has(h.name) && chosen.length < pace) { seen.add(h.name); chosen.push(h); }
    }));
    HABIT_LIBRARY.forEach((h) => {
      if (!seen.has(h.name) && chosen.length < pace) { seen.add(h.name); chosen.push(h); }
    });

    const habits = chosen.map((h) => ({
      id: `h_${uid()}`, ...h, log: {}, restDays: {}, freezesUsed: [],
    }));
    const goals = picked.map((id) => {
      const p = GOAL_PRESETS.find((x) => x.id === id);
      const linked = habits.filter((h) => (id === 'health' && h.category === 'Health') || (id === 'stress' && h.category === 'Mind') || (id === 'learning' && h.category === 'Growth')).map((h) => h.id);
      return {
        id: `g_${uid()}`,
        title: p ? p.label : id,
        current: 0,
        target: id === 'learning' ? 200 : 30,
        unit: id === 'learning' ? 'pages' : 'days',
        category: id === 'health' ? 'Health' : id === 'stress' || id === 'family' ? 'Mind' : 'Growth',
        deadline: '2027-12-31',
        milestones: [
          { q: 'Q1', text: 'Build routine', done: false },
          { q: 'Q2', text: 'Stay steady', done: false },
          { q: 'Q3', text: 'Push forward', done: false },
          { q: 'Q4', text: 'Review & celebrate', done: false },
        ],
        linkedHabitIds: linked,
        archived: false,
      };
    });
    if ((ans.customGoal || '').trim()) {
      goals.push({
        id: `g_${uid()}`, title: ans.customGoal.trim(), current: 0, target: 30, unit: 'steps',
        category: 'Growth', deadline: '2027-12-31',
        milestones: [
          { q: 'Q1', text: 'Start', done: false }, { q: 'Q2', text: 'Progress', done: false },
          { q: 'Q3', text: 'Momentum', done: false }, { q: 'Q4', text: 'Complete', done: false },
        ],
        linkedHabitIds: [], archived: false,
      });
    }

    const base = defaultState();
    return {
      ...base,
      userName: nm,
      habits,
      goals,
      tasks: [
        { id: uid(), date: TODAY, text: habits[0] ? habits[0].name : 'Start with a 5-minute stress reset', slot: 'morning', tag: 'habit', done: false },
        { id: uid(), date: TODAY, text: 'Review workshop planning checklist', slot: 'afternoon', tag: 'workshop', phaseId: 'ph_plan', dueDate: TODAY, done: false },
      ],
    };
  }

  function renderOnboarding() {
    const total = 3;
    const prog = `<div class="ob-top"><button type="button" class="icon-btn" id="obBack" aria-label="Back" ${obStep === 0 ? 'style="visibility:hidden;"' : ''}>←</button><div class="ob-prog-track"><div class="ob-prog-fill" style="width:${((obStep + 1) / total) * 100}%;"></div></div><span class="eyebrow">${obStep + 1}/${total}</span></div>`;
    let body = '';
    if (obStep === 0) {
      body = `${prog}<h1 style="margin:0;font-size:24px;font-weight:800;">Welcome to Dayflow</h1><p class="muted">A calm space for your 2027 goals, habits, family time, and workshop.</p>
        <div><label class="field-label" for="obName">What should we call you?</label><input id="obName" class="input-base" type="text" value="${esc(obData.name)}" placeholder="Your name"/></div>
        <button type="button" class="btn-primary" id="obNext" style="width:100%;">Continue</button>`;
    } else if (obStep === 1) {
      body = `${prog}<h2 style="margin:0;font-size:20px;font-weight:800;">Your 2027 goals</h2><p class="muted">Select all that matter to you, or add a custom goal.</p>
        <div class="ob-grid-2">${GOAL_PRESETS.map((g) => `<button type="button" class="ob-choice ${obData.goals.includes(g.id) ? 'active' : ''}" data-og="${g.id}"><span>${g.icon}</span><strong>${esc(g.label)}</strong></button>`).join('')}</div>
        <div><label class="field-label" for="obCustom">Custom goal (optional)</label><input id="obCustom" class="input-base" type="text" value="${esc(obData.customGoal)}" placeholder="Add your own goal"/></div>
        <button type="button" class="btn-primary" id="obNext" style="width:100%;">Continue</button>`;
    } else {
      body = `${prog}<h2 style="margin:0;font-size:20px;font-weight:800;">Daily habit pace</h2><p class="muted">Choose a steady number you can keep up every week.</p>
        <div class="ob-grid-3">${[[3,'Light','3/day'],[5,'Steady','5/day'],[7,'Full','7/day']].map(([n, l, sub]) => `<button type="button" class="ob-choice ${obData.pace === n ? 'active' : ''}" data-op="${n}"><strong>${l}</strong><span class="muted">${sub}</span></button>`).join('')}</div>
        <button type="button" class="btn-primary" id="obFinish" style="width:100%;">Start Dayflow</button>`;
    }
    onboardCard.innerHTML = body;
    const back = onboardCard.querySelector('#obBack');
    if (back) back.onclick = () => { obStep = Math.max(0, obStep - 1); renderOnboarding(); };
    const next = onboardCard.querySelector('#obNext');
    if (next) next.onclick = () => {
      if (obStep === 0) obData.name = onboardCard.querySelector('#obName').value.trim();
      if (obStep === 1) obData.customGoal = onboardCard.querySelector('#obCustom').value.trim();
      obStep++; renderOnboarding();
    };
    onboardCard.querySelectorAll('[data-og]').forEach((b) => {
      b.onclick = () => {
        obData.customGoal = onboardCard.querySelector('#obCustom')?.value || '';
        const id = b.dataset.og;
        obData.goals = obData.goals.includes(id) ? obData.goals.filter((x) => x !== id) : [...obData.goals, id];
        if (!obData.goals.length) obData.goals = [id];
        renderOnboarding();
      };
    });
    onboardCard.querySelectorAll('[data-op]').forEach((b) => { b.onclick = () => { obData.pace = Number(b.dataset.op); renderOnboarding(); }; });
    const fin = onboardCard.querySelector('#obFinish');
    if (fin) fin.onclick = () => {
      state = buildPersonalApp(obData);
      selectedDate = TODAY; activeTab = 'home';
      saveState();
      try { localStorage.setItem(WELCOME_KEY, '1'); } catch (e) {}
      welcomeEl.classList.add('hidden');
      render();
      showToast(`Welcome, ${state.userName}`);
    };
  }

  function showWelcome() {
    obStep = 0;
    obData.name = state.userName === 'Friend' ? '' : state.userName;
    welcomeEl.classList.remove('hidden');
    renderOnboarding();
  }

  /* ── Router ── */
  function render() {
    const prevY = window.scrollY;
    const navTab = activeTab;
    document.querySelectorAll('.tab-btn').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === navTab ? 'true' : 'false'));
    const vt = document.getElementById('topViewTag'); if (vt) vt.textContent = TAB_TITLES[activeTab] || 'Home';
    const xp = document.getElementById('topXpPill'); if (xp) xp.textContent = `${state.xp || 0} XP`;
    const sp = document.getElementById('topStreakPill'); if (sp) sp.textContent = `${overallStreak()}d`;

    const main = document.getElementById('mainContent');
    if (activeTab === 'home') renderHome(main);
    else if (activeTab === 'insights') renderInsights(main);
    else if (activeTab === 'habits') renderHabits(main);
    else if (activeTab === 'today') renderToday(main);
    else if (activeTab === 'plan') renderPlan(main);
    else renderSettings(main);

    try { window.scrollTo({ top: render._lastTab === activeTab ? prevY : 0, behavior: 'instant' }); } catch (e) {}
    render._lastTab = activeTab;
    ensureTimerLoop();
    syncNativeWidget();
  }

  /* ── 1. HOME (Calm) ── */
  function findNextUp() {
    const h = state.habits.find((x) => isDueToday(x) && !(x.log && x.log[TODAY]));
    if (h) return { type: 'habit', id: h.id, label: 'Next Habit', title: h.name, sub: h.sub || h.category };
    const t = state.tasks.find((x) => x.date === TODAY && !x.done);
    if (t) return { type: 'task', id: t.id, label: 'Next Task', title: t.text, sub: t.slot || 'Today' };
    const b = blocksForDate(TODAY).find((x) => !x.done);
    if (b) return { type: 'block', id: b.id, label: 'Next Block', title: b.title, sub: fmtRange(b.start, b.duration) };
    return null;
  }

  function renderHome(c) {
    const dueHabits = state.habits.filter(isDueToday);
    const doneH = dueHabits.filter((h) => h.log && h.log[TODAY]).length;
    const totalH = dueHabits.length;
    const pct = totalH ? Math.round((doneH / totalH) * 100) : 0;
    const next = findNextUp();
    const moodToday = state.moods[TODAY] || { score: 0, note: '' };
    const wsDays = daysUntil(state.workshop.openingDate);
    const isSunday = new Date().getDay() === 0;
    const isMonthEnd = isLastDayOfMonth(TODAY);
    const lastWeekly = state.reviews.filter((r) => r.type === 'weekly').map((r) => r.date).sort().pop();
    const weeklyDue = !lastWeekly || Math.round((fromKey(TODAY) - fromKey(lastWeekly)) / 86400000) >= 7;
    const reviewNeeded = (isSunday || isMonthEnd || weeklyDue) && !state.reviews.some((r) => r.date === TODAY);

    c.innerHTML = `
      <section class="home-hero">
        <div class="home-hero-top">
          <div class="home-hero-greet">
            <p class="eyebrow">${esc(fmtDateLong(TODAY))}</p>
            <h1 class="home-greet-title">${esc(greeting())}, ${esc(state.userName)}</h1>
            <p class="home-hero-sub">${totalH ? `${doneH} of ${totalH} due habits done` : 'No habits due today'}</p>
          </div>
          <div class="ring-box home-ring-box">
            ${ringSvg(pct, 82, 'var(--accent)', 7.5)}
            <div class="ring-center tabular"><span>${pct}%</span><span class="ring-sub">done</span></div>
          </div>
        </div>

        <div class="home-next-strip">
          <div class="home-next-meta">
            <span class="home-next-pill">${next ? esc(next.label) : 'ALL DONE'}</span>
            <p class="home-next-title">${next ? esc(next.title) : 'All caught up for today'}</p>
            <p class="home-next-sub">${next ? esc(next.sub) : 'Enjoy calm space or plan tomorrow.'}</p>
          </div>
          ${next ? `<button type="button" id="markNextBtn" class="btn-primary home-next-btn">Mark done</button>` : `<button type="button" id="goTodayEmptyBtn" class="btn-soft home-next-btn">Open Today</button>`}
        </div>
      </section>

      <section class="bento-card card-pad home-due-card">
        <div class="section-head">
          <h3>Due today</h3>
          ${totalH ? `<span class="home-count-pill tabular">${doneH}/${totalH}</span>` : ''}
        </div>
        ${totalH ? `<div class="home-mini-track" aria-hidden="true"><div class="home-mini-fill" style="width:${pct}%;"></div></div>` : ''}
        ${dueHabits.length ? `<div class="habit-grid home-habit-grid">${dueHabits.map((h) => {
          const done = Boolean(h.log && h.log[TODAY]);
          const color = CAT_VARS[h.category] || CAT_VARS.Health;
          return `<div class="habit-row home-habit-row ${done ? 'done' : ''}" data-hrow="${h.id}" style="--h-color:${color};">
            <button type="button" class="habit-toggle-btn home-check-btn" data-htog="${h.id}" aria-label="Mark ${esc(h.name)} ${done ? 'incomplete' : 'done'}"><span class="home-check-ring" aria-hidden="true">${done ? '✓' : ''}</span></button>
            <button type="button" class="habit-main" data-hstat="${h.id}">
              <p class="habit-name">${esc(h.name)}</p>
              <p class="habit-sub">${esc(h.sub || h.category)}</p>
            </button>
            <span class="cat-pill"><span class="cat-dot" style="background:${color};"></span>${esc(h.category)}</span>
          </div>`;
        }).join('')}</div>` : `
          <div class="empty-state">
            <p class="body-text">No habits due today.</p>
            <button type="button" id="addFirstHBtn" class="btn-primary">Add a habit</button>
          </div>`}
      </section>

      <section class="bento-card card-pad home-mood-card">
        <div class="section-head">
          <div><p class="eyebrow">Daily Check-in</p><h3>How are you feeling?</h3></div>
          ${moodToday.score ? `<span class="cat-pill">${MOOD_META[moodToday.score - 1].face} ${MOOD_META[moodToday.score - 1].label}</span>` : ''}
        </div>
        <div class="mood-row">
          ${MOOD_META.map((m) => `<button type="button" class="mood-btn ${moodToday.score === m.val ? 'active' : ''}" data-mood="${m.val}" aria-label="${m.label} (${m.val} of 5)"><span class="mood-face" aria-hidden="true">${m.face}</span><span>${m.label}</span></button>`).join('')}
        </div>
        <div class="home-note-row">
          <input id="moodNoteInp" class="input-base" type="text" placeholder="Optional one-line note..." value="${esc(moodToday.note || '')}"/>
          <button type="button" id="saveMoodNoteBtn" class="btn-soft">Save</button>
        </div>
      </section>

      ${reviewNeeded ? `
        <section class="bento-card card-pad home-review-card">
          <div class="section-head">
            <div><p class="eyebrow">${isMonthEnd ? 'Monthly Review' : 'Weekly Review'}</p><h3>Take 3 minutes to reflect</h3></div>
            <button type="button" id="openReviewBtn" class="btn-primary">Start review</button>
          </div>
        </section>` : ''}

      <button type="button" class="ticket-card home-ws-card" id="openWorkshopCard">
        <div class="home-ws-meta">
          <p class="eyebrow">Workshop Countdown</p>
          <h3 class="home-ws-title">${esc(state.workshop.title)}</h3>
          <p class="muted">Opening ${fmtDateNice(state.workshop.openingDate)} ${fromKey(state.workshop.openingDate).getFullYear()}</p>
        </div>
        <div class="home-ws-right">
          <div class="digit-group"><span class="digit-box tabular">${wsDays}</span><span class="digit-unit">days left</span></div>
          <span class="home-ws-chev" aria-hidden="true">›</span>
        </div>
      </button>
    `;

    const mn = c.querySelector('#markNextBtn');
    if (mn && next) mn.onclick = () => {
      if (next.type === 'habit') toggleHabit(next.id, TODAY, false);
      else if (next.type === 'task') { const t = state.tasks.find((x) => x.id === next.id); if (t) { t.done = true; saveState(); render(); showToast('Task done'); } }
      else { const b = state.blocks.find((x) => x.id === next.id); if (b) { b.done = true; saveState(); render(); showToast('Block done'); } }
    };
    const gt = c.querySelector('#goTodayEmptyBtn'); if (gt) gt.onclick = () => { activeTab = 'today'; render(); };
    const af = c.querySelector('#addFirstHBtn'); if (af) af.onclick = openHabitModal;
    const rv = c.querySelector('#openReviewBtn'); if (rv) rv.onclick = () => openReviewModal(isMonthEnd ? 'monthly' : 'weekly');
    c.querySelector('#openWorkshopCard').onclick = () => { planView = 'workshop'; activeTab = 'plan'; render(); };
    c.querySelectorAll('[data-htog]').forEach((b) => { b.onclick = () => toggleHabit(b.dataset.htog, TODAY, true); });
    c.querySelectorAll('[data-hstat]').forEach((b) => { b.onclick = () => openHabitDetailModal(b.dataset.hstat); });
    c.querySelectorAll('[data-mood]').forEach((b) => {
      b.onclick = () => {
        const note = c.querySelector('#moodNoteInp')?.value.trim() || '';
        state.moods[TODAY] = { score: Number(b.dataset.mood), note };
        saveState(); render(); showToast('Mood saved');
      };
    });
    c.querySelector('#saveMoodNoteBtn').onclick = () => {
      const note = c.querySelector('#moodNoteInp').value.trim();
      const score = (state.moods[TODAY] && state.moods[TODAY].score) || 3;
      state.moods[TODAY] = { score, note };
      saveState(); showToast('Note saved');
    };
  }

  /* ── 2. INSIGHTS (KPIs, Weekly Curve, Collapsible Details) ── */
  function moodHabitCorrelation() {
    const entries = Object.entries(state.moods).filter(([, m]) => m && m.score);
    if (entries.length < 2) return '';
    const best = entries.filter(([, m]) => m.score >= 4).map(([d]) => d);
    const worst = entries.filter(([, m]) => m.score <= 2).map(([d]) => d);
    const topIn = (dates) => {
      if (!dates.length || !state.habits.length) return 'none logged yet';
      let bestH = null, bestC = 0;
      state.habits.forEach((h) => { const cnt = dates.filter((d) => h.log && h.log[d]).length; if (cnt > bestC) { bestC = cnt; bestH = h.name; } });
      return bestH ? `${bestH} (${bestC}d)` : 'none logged';
    };
    return `<p class="muted" style="margin-top:8px;">Best mood days: <strong>${esc(topIn(best))}</strong> · Lowest mood days: <strong>${esc(topIn(worst))}</strong></p>`;
  }

  const insightsOpen = {};
  function renderInsights(c) {
    const totalH = state.habits.length || 1;
    const dueList = state.habits.filter(isDueToday);
    const dailyDone = dueList.filter((h) => h.log && h.log[TODAY]).length;
    const dailyPct = dueList.length ? Math.round((dailyDone / dueList.length) * 100) : 0;
    const week = Array.from({ length: 7 }, (_, i) => addDays(TODAY, i - 6));
    const wLabels = week.map((d) => fromKey(d).toLocaleDateString(undefined, { weekday: 'short' }));
    const wCounts = week.map((d) => state.habits.filter((h) => h.log && h.log[d]).length);
    const wVals = wCounts.map((cnt) => state.habits.length ? Math.round((cnt / totalH) * 100) : 0);
    const weeklyAvg = Math.round(wVals.reduce((a, b) => a + b, 0) / 7);
    const last30 = Array.from({ length: 30 }, (_, i) => addDays(TODAY, i - 29));
    const cons30 = state.habits.length ? Math.round((last30.reduce((a, d) => a + state.habits.filter((h) => h.log && h.log[d]).length, 0) / (30 * totalH)) * 100) : 0;
    const streak = overallStreak();
    const chart = weeklyCurveSvg(wVals, wLabels, wCounts);

    const colSection = (key, title, bodyHtml) => {
      const open = Boolean(insightsOpen[key]);
      return `<section class="bento-card col-card">
        <div class="col-head">
          <h3>${esc(title)}</h3>
          <button type="button" class="col-toggle" data-col="${key}" aria-expanded="${open}">${open ? 'Hide' : 'Show'}</button>
        </div>
        <div class="col-body ${open ? '' : 'hidden'}" data-col-body="${key}">${bodyHtml}</div>
      </section>`;
    };

    const hm90 = `<div class="heatmap-scroll"><div class="heatmap-matrix">${Array.from({ length: 90 }, (_, i) => {
      const d = addDays(TODAY, i - 89);
      const cnt = state.habits.filter((h) => h.log && h.log[d]).length;
      const r = state.habits.length ? cnt / state.habits.length : 0;
      const lv = r === 0 ? 0 : r < 0.34 ? 1 : r < 0.67 ? 2 : r < 1 ? 3 : 4;
      return `<span class="hm-sq lvl-${lv}" title="${d}: ${cnt}/${state.habits.length}"></span>`;
    }).join('')}</div></div>`;

    const energyHtml = `<div class="energy-bars">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((lbl, i) => `
      <button type="button" class="energy-col" data-eidx="${i}" aria-label="Energy on ${lbl}: ${state.energy[i]} of 5">
        <span class="e-track"><span class="e-fill" style="height:${(state.energy[i] / 5) * 100}%;"></span></span>
        <span class="e-label">${lbl} · ${state.energy[i]}</span>
      </button>`).join('')}</div>`;

    const reviewsHtml = `
      <div class="section-head"><span class="muted">Saved reflections</span><button type="button" id="newRevBtn" class="btn-soft">Write review</button></div>
      ${state.reviews.length ? state.reviews.slice().reverse().map((r) => `
        <div class="goal-card">
          <strong>${esc(r.type === 'monthly' ? 'Monthly' : 'Weekly')} · ${fmtDateNice(r.date)}</strong>
          ${r.wins ? `<p class="body-text"><strong>Wins:</strong> ${esc(r.wins)}</p>` : ''}
          ${r.drained ? `<p class="muted"><strong>Drained:</strong> ${esc(r.drained)}</p>` : ''}
          ${r.restored ? `<p class="muted"><strong>Restored:</strong> ${esc(r.restored)}</p>` : ''}
          ${r.priorities ? `<p class="body-text"><strong>Top 3:</strong> ${esc(r.priorities)}</p>` : ''}
        </div>`).join('') : `<p class="muted">No reviews saved yet.</p>`}`;

    c.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-tile"><span class="eyebrow">Daily</span><span class="kpi-val tabular">${dailyPct}%</span></div>
        <div class="kpi-tile"><span class="eyebrow">7-day</span><span class="kpi-val tabular">${weeklyAvg}%</span></div>
        <div class="kpi-tile"><span class="eyebrow">30-day</span><span class="kpi-val tabular">${cons30}%</span></div>
        <div class="kpi-tile"><span class="eyebrow">Streak</span><span class="kpi-val tabular">${streak}d</span></div>
      </div>

      <section class="bento-card card-pad">
        <div class="section-head"><h3>Weekly completion curve</h3><span class="scrub-readout tabular" id="scrubReadout">${wLabels[6]} · ${wVals[6]}% (${wCounts[6]}/${state.habits.length})</span></div>
        ${chart.svg}
      </section>

      ${colSection('cats', 'Habit categories', donutCategorySvg())}
      ${colSection('areas', 'Five life areas', radarBalanceSvg())}
      ${colSection('mood', '30-day mood trend', moodTrendSvg() + moodHabitCorrelation())}
      ${colSection('sleep', '14-day sleep consistency', `<button type="button" id="logSleepBtn" class="btn-soft" style="align-self:flex-start;">Log sleep</button>${sleepConsistencySvg()}`)}
      ${colSection('energy', 'Energy by weekday', energyHtml)}
      ${colSection('heat', '90-day heatmap', hm90)}
      ${colSection('reviews', 'Reviews', reviewsHtml)}
    `;

    c.querySelectorAll('[data-col]').forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.col;
        insightsOpen[k] = !insightsOpen[k];
        const body = c.querySelector(`[data-col-body="${k}"]`);
        if (body) body.classList.toggle('hidden', !insightsOpen[k]);
        btn.textContent = insightsOpen[k] ? 'Hide' : 'Show';
        btn.setAttribute('aria-expanded', String(insightsOpen[k]));
      };
    });
    const ls = c.querySelector('#logSleepBtn'); if (ls) ls.onclick = openSleepModal;
    const nr = c.querySelector('#newRevBtn'); if (nr) nr.onclick = () => openReviewModal('weekly');
    c.querySelectorAll('[data-eidx]').forEach((b) => { b.onclick = () => openEnergyModal(Number(b.dataset.eidx)); });

    const svg = c.querySelector('#trendSvg'), readout = c.querySelector('#scrubReadout'), guide = c.querySelector('#scrubGuide'), dot = c.querySelector('#scrubDot');
    if (svg && readout && guide && dot) {
      const pick = (clientX) => {
        const rect = svg.getBoundingClientRect();
        const xSvg = ((clientX - rect.left) / rect.width) * chart.W;
        let best = chart.pts[0], bd = Infinity;
        for (const p of chart.pts) { const d = Math.abs(p.x - xSvg); if (d < bd) { bd = d; best = p; } }
        guide.setAttribute('x1', best.x); guide.setAttribute('x2', best.x);
        dot.setAttribute('cx', best.x); dot.setAttribute('cy', best.y);
        readout.textContent = `${best.lbl} · ${best.v}% (${best.cnt}/${state.habits.length})`;
      };
      let dragging = false;
      svg.addEventListener('pointerdown', (e) => { dragging = true; pick(e.clientX); });
      svg.addEventListener('pointermove', (e) => { if (dragging) pick(e.clientX); });
      svg.addEventListener('pointerup', () => { dragging = false; });
      svg.addEventListener('pointercancel', () => { dragging = false; });
    }
  }

  /* ── 3. HABITS (Editing, History & Goals — NO daily checkboxes!) ── */
  function renderHabits(c) {
    const activeHabits = state.habits.filter((h) => !h.archived);
    const vis = state.habitCat === 'All' ? activeHabits : activeHabits.filter((h) => h.category === state.habitCat);
    const activeGoals = state.goals.filter((g) => !g.archived);
    const archivedGoals = state.goals.filter((g) => g.archived);

    c.innerHTML = `
      <section class="bento-card card-pad">
        <div class="section-head">
          <h2>Habits</h2>
          <div class="btn-group">
            <button type="button" id="ideasBtn" class="btn-soft">Library</button>
            <button type="button" id="addHabitBtn" class="btn-primary">+ Habit</button>
          </div>
        </div>
        <div class="seg-bar">
          ${['All', 'Health', 'Mind', 'Growth'].map((cat) => `<button type="button" class="seg-btn ${state.habitCat === cat ? 'active' : ''}" data-hcat="${cat}">${cat}</button>`).join('')}
        </div>
        ${vis.length ? `<div class="habit-grid">${vis.map((h) => {
          const st = computeHabitStreak(h);
          const color = CAT_VARS[h.category] || CAT_VARS.Health;
          const sched = h.scheduleType === 'weekly' ? `${h.weeklyTarget}/wk` : 'Daily';
          return `<button type="button" class="habit-row" data-hstat="${h.id}" style="--h-color:${color};width:100%;text-align:left;cursor:pointer;">
            <span class="cat-dot" style="background:${color};margin-left:8px;"></span>
            <div class="habit-main" style="pointer-events:none;">
              <p class="habit-name">${esc(h.name)}</p>
              <p class="habit-sub">${sched} · ${st}d streak</p>
            </div>
            <span class="cat-pill">${esc(h.category)}</span>
          </button>`;
        }).join('')}</div>` : `
          <div class="empty-state">
            <p class="body-text">No habits yet. Start small and build momentum.</p>
            <button type="button" id="emptyHabitBtn" class="btn-primary">Add your first habit</button>
          </div>`}
      </section>

      <section class="bento-card card-pad">
        <div class="section-head">
          <h2>Goals</h2>
          <button type="button" id="addGoalBtn" class="btn-primary">+ Goal</button>
        </div>
        ${activeGoals.length ? activeGoals.map((g) => {
          const pct = g.target ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
          const linkedNames = (g.linkedHabitIds || []).map((id) => state.habits.find((h) => h.id === id)?.name).filter(Boolean);
          return `<div class="goal-card">
            <div class="goal-top">
              <div class="goal-meta">
                <p class="goal-title">${esc(g.title)}</p>
                <p class="muted tabular">${g.current} / ${g.target} ${esc(g.unit)} (${pct}%)</p>
                <p class="muted tabular goal-date">Due ${esc(g.deadline || '2027-12-31')}</p>
                ${linkedNames.length ? `<p class="muted">Linked: ${esc(linkedNames.join(', '))}</p>` : ''}
              </div>
              <div class="goal-actions">
                <button type="button" class="btn-soft" style="padding:0 12px;" data-ginc="${g.id}">+1</button>
                <button type="button" class="icon-btn" data-gedit="${g.id}" aria-label="Edit goal">✎</button>
              </div>
            </div>
            <div class="goal-track"><div class="goal-fill" style="width:${pct}%;background:${CAT_VARS[g.category] || 'var(--accent)'};"></div></div>
            <div class="q-grid">
              ${(g.milestones || []).map((m, mi) => `<button type="button" class="q-chip ${m.done ? 'done' : ''}" data-gm="${g.id}:${mi}" title="${esc(m.text)}">${esc(m.q)}</button>`).join('')}
            </div>
          </div>`;
        }).join('') : `
          <div class="empty-state">
            <p class="body-text">No active goals yet.</p>
            <button type="button" id="emptyGoalBtn" class="btn-primary">Add your first goal</button>
          </div>`}
        ${archivedGoals.length ? `<details class="adv-box"><summary>Archived goals (${archivedGoals.length})</summary><div class="adv-body">${archivedGoals.map((g) => `<div class="dl-row"><span>${esc(g.title)}</span><button type="button" class="btn-soft" data-gunarch="${g.id}">Restore</button></div>`).join('')}</div></details>` : ''}
      </section>
    `;

    c.querySelector('#ideasBtn').onclick = openLibraryModal;
    c.querySelector('#addHabitBtn').onclick = openHabitModal;
    const eh = c.querySelector('#emptyHabitBtn'); if (eh) eh.onclick = openHabitModal;
    c.querySelector('#addGoalBtn').onclick = () => openGoalModal(null);
    const eg = c.querySelector('#emptyGoalBtn'); if (eg) eg.onclick = () => openGoalModal(null);
    c.querySelectorAll('[data-hcat]').forEach((b) => { b.onclick = () => { state.habitCat = b.dataset.hcat; saveState(); render(); }; });
    c.querySelectorAll('[data-hstat]').forEach((b) => { b.onclick = () => openHabitDetailModal(b.dataset.hstat); });
    c.querySelectorAll('[data-ginc]').forEach((b) => {
      b.onclick = () => { const g = state.goals.find((x) => x.id === b.dataset.ginc); if (g) { g.current = Math.min(g.target, g.current + 1); saveState(); render(); } };
    });
    c.querySelectorAll('[data-gedit]').forEach((b) => { b.onclick = () => openGoalModal(b.dataset.gedit); });
    c.querySelectorAll('[data-gm]').forEach((b) => {
      b.onclick = () => { const [gid, mi] = b.dataset.gm.split(':'); const g = state.goals.find((x) => x.id === gid); if (g && g.milestones[mi]) { g.milestones[mi].done = !g.milestones[mi].done; saveState(); render(); } };
    });
    c.querySelectorAll('[data-gunarch]').forEach((b) => {
      b.onclick = () => { const g = state.goals.find((x) => x.id === b.dataset.gunarch); if (g) { g.archived = false; saveState(); render(); } };
    });
  }

  /* ── Helper: Visual Day Timeline (used in Plan -> Week) ── */
  function fmtClockShort(hrFloat) {
    const h = Math.floor(hrFloat), m = Math.round((hrFloat - h) * 60);
    return `${h}:${String(m).padStart(2, '0')}`;
  }
  function fmtDurShort(hrs) {
    const totalM = Math.max(0, Math.round(hrs * 60));
    const h = Math.floor(totalM / 60), m = totalM % 60;
    return h && m ? `${h}h ${m}m` : h ? `${h}h` : `${m}m`;
  }
  function renderTimelineHtml(blocks, dateKey) {
    const sl = state.sleep[dateKey] || {};
    const wakeMin = timeToMinutes(sl.wakeTime);
    const bedMin = timeToMinutes(sl.bedtime);
    const wakeHr = wakeMin !== null ? wakeMin / 60 : 8;
    const bedHr = bedMin !== null ? bedMin / 60 : 23.25;
    const items = [
      { id: '_wake', kind: 'anchor', style: 'morning', icon: '⏰', title: 'Rise and Shine', start: wakeHr, duration: 0.5, recurring: true, done: Boolean(sl.wakeTime) },
      ...blocks.map((b) => ({
        id: b.id, kind: 'block', style: b.protected ? 'night' : 'block',
        icon: b.icon || (b.protected ? '🛡️' : '⏱'), title: b.title, start: b.start, duration: b.duration,
        color: b.color || '', subtasks: Array.isArray(b.subtasks) ? b.subtasks : [],
        notes: b.notes || '', alerts: Array.isArray(b.alerts) ? b.alerts : [],
        recurring: Boolean(b.recurringWeekly || (b.repeat && b.repeat !== 'once')),
        protected: Boolean(b.protected), done: Boolean(b.done),
      })),
      { id: '_bed', kind: 'anchor', style: 'night', icon: '🌙', title: 'Wind Down', start: bedHr, duration: 0.5, recurring: true, done: Boolean(sl.bedtime) },
    ].sort((a, b) => a.start - b.start);

    const now = new Date();
    const nowHr = dateKey === TODAY ? now.getHours() + now.getMinutes() / 60 : -1;
    let out = '<div class="tl-wrap">';
    for (let i = 0; i < items.length; i++) {
      const it = items[i], next = items[i + 1], isNight = it.style === 'night';
      const nodeStyle = it.color ? `style="border-color:${esc(it.color)};background:color-mix(in srgb,${esc(it.color)} 20%,var(--surface));"` : '';
      const ringStyle = (!it.done && it.color) ? `style="border-color:${esc(it.color)};"` : '';
      const subBadge = it.subtasks && it.subtasks.length ? `<span>· ${it.subtasks.filter((x) => x.done).length}/${it.subtasks.length} steps</span>` : '';
      const alertBadge = it.alerts && it.alerts.length ? '<span title="Alert set">🔔</span>' : '';
      out += `<div class="tl-item">
        <div class="tl-time">${fmtClockShort(it.start)}</div>
        <div class="tl-rail-col"><div class="tl-node ${it.style} ${it.done ? 'done' : ''}" ${nodeStyle} aria-hidden="true">${esc(it.icon)}</div></div>
        <div class="tl-content" ${it.kind === 'anchor' ? 'data-tl-sleep="1" style="cursor:pointer;"' : `data-bdet="${it.id}" style="cursor:pointer;"`}>
          <div class="tl-meta"><span>${fmtRange(it.start, it.duration)}</span>${it.recurring ? '<span title="Repeats">↻</span>' : ''}${alertBadge}${it.protected ? '<span>· Protected</span>' : ''}${subBadge}</div>
          <div class="tl-title ${it.done ? 'done' : ''}">${esc(it.title)}</div>
        </div>
        <div class="tl-actions">
          <button type="button" class="tl-ring-btn" ${it.kind === 'block' ? `data-btog="${it.id}"` : 'data-tl-sleep="1"'} aria-label="Toggle ${esc(it.title)}">
            <span class="tl-ring ${isNight ? 'night' : ''} ${it.done ? 'done' : ''}" ${ringStyle}>${it.done ? '✓' : ''}</span>
          </button>
          ${it.kind === 'block' ? `<button type="button" class="icon-btn danger" data-bdel="${it.id}" aria-label="Delete block">×</button>` : ''}
        </div>
      </div>`;
      if (next) {
        const gapStart = it.start + it.duration, gapHrs = next.start - gapStart;
        if (gapHrs >= 0.4) {
          const hasNow = nowHr >= gapStart && nowHr <= next.start;
          const timeLbl = hasNow ? fmtClockShort(nowHr) : fmtClockShort(gapStart);
          const remHrs = hasNow ? (next.start - nowHr) : gapHrs;
          const suggested = Math.max(6, Math.min(23, Math.floor(hasNow ? nowHr + 0.25 : gapStart)));
          out += `<div class="tl-gap">
            <div class="tl-time ${hasNow ? 'now' : ''}">${timeLbl}</div>
            <div class="tl-rail-col"><div class="tl-line ${hasNow ? 'active' : ''}"></div></div>
            <div class="tl-gap-body">
              <div class="tl-gap-txt">Free <strong>${fmtDurShort(remHrs)}</strong>${hasNow ? ', next approaching.' : ''}</div>
              <button type="button" class="tl-add-pill" data-tl-add="${suggested}">+ Add block</button>
            </div>
          </div>`;
        }
      }
    }
    return out + '</div>';
  }

  /* ── 4. TODAY (Grouped: "Do now" & "Log"; NO Time blocks here) ── */
  function renderToday(c) {
    const week = Array.from({ length: 7 }, (_, i) => addDays(getMonday(selectedDate), i));
    const names = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const allTasks = state.tasks.filter((t) => t.date === selectedDate || t.dueDate === selectedDate);
    const uniqueTasks = Array.from(new Map(allTasks.map((t) => [t.id, t])).values());
    const slotNow = currentSlot();
    const sleepToday = state.sleep[selectedDate] || { bedtime: '', wakeTime: '' };
    const t = state.timer;
    const remSec = getTimerRemainingSec();

    c.innerHTML = `
      <p class="group-label">Do now</p>
      <section class="bento-card card-pad">
        <div class="week-strip">${week.map((d, i) => `<button type="button" class="week-day-pill ${d === selectedDate ? 'selected' : ''}" data-dpick="${d}"><span class="wd-name">${names[i]}</span><span class="wd-num tabular">${fromKey(d).getDate()}</span></button>`).join('')}</div>
      </section>

      <section class="bento-card card-pad">
        <div class="pomo-row">
          <div class="pomo-ring-wrap">
            <svg class="pomo-ring-svg" width="164" height="164" viewBox="0 0 164 164" aria-hidden="true">
              <defs><linearGradient id="pomoGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="var(--accent)"/><stop offset="100%" stop-color="var(--accent-2)"/></linearGradient></defs>
              <circle cx="82" cy="82" r="72" fill="none" stroke="var(--surface-soft)" stroke-width="10"/>
              <circle id="pomoArc" class="pomo-arc svg-glow" cx="82" cy="82" r="72" fill="none" stroke="${t.mode === 'focus' ? 'url(#pomoGrad)' : 'var(--cat-growth)'}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(2 * Math.PI * 72).toFixed(2)}" stroke-dashoffset="${((2 * Math.PI * 72) * (1 - (t.durationSec ? remSec / t.durationSec : 1))).toFixed(2)}"/>
            </svg>
            <div class="pomo-ring-center">
              <span class="pomo-status"><span class="pomo-live-dot ${t.running ? 'active' : ''}"></span>${t.mode === 'focus' ? 'Focus' : 'Break'}</span>
              <div id="pomoVal" class="pomo-num tabular">${fmtTimer(remSec)}</div>
              <span class="pomo-sub">${t.mode === 'focus' ? `${t.focusMinutes || 25} min` : `${t.breakMinutes || 5} min`}</span>
            </div>
          </div>
          <div class="btn-group" style="justify-content:center;">
            <button type="button" id="pomoToggle" class="btn-primary">${t.running ? 'Pause' : 'Start'}</button>
            <button type="button" id="pomoEditBtn" class="btn-soft">Set time</button>
            <button type="button" id="pomoMode" class="btn-soft">${t.mode === 'focus' ? 'Break' : 'Focus'}</button>
            <button type="button" id="pomoReset" class="btn-soft">Reset</button>
          </div>
        </div>
        <div class="seg-bar" role="group" aria-label="Focus duration presets">
          ${[15, 25, 45, 60].map((m) => `<button type="button" class="seg-btn ${t.mode === 'focus' && Number(t.focusMinutes || 25) === m ? 'active' : ''}" data-pmin="${m}">${m}m</button>`).join('')}
        </div>
      </section>

      <section class="bento-card card-pad">
        <div class="section-head"><h3>Tasks</h3><span class="muted tabular">${uniqueTasks.filter((x) => x.done).length}/${uniqueTasks.length}</span></div>
        <form id="taskForm" class="task-form">
          <input id="taskInp" class="input-base" type="text" required placeholder="What matters today?"/>
          <select id="taskSlot" class="input-base" aria-label="Time of day">
            <option value="morning">Morning</option>
            <option value="afternoon" ${slotNow === 'afternoon' ? 'selected' : ''}>Afternoon</option>
            <option value="evening" ${slotNow === 'evening' ? 'selected' : ''}>Evening</option>
          </select>
          <button type="submit" class="btn-primary">Add</button>
        </form>
        ${uniqueTasks.length ? ['morning', 'afternoon', 'evening'].map((slot) => {
          const items = uniqueTasks.filter((x) => (x.slot || 'morning') === slot);
          if (!items.length) return '';
          return `<div class="stack-sm"><span class="eyebrow">${slot}</span>${items.map((x) => `
            <div class="task-row">
              <button type="button" class="check-circle ${x.done ? 'done' : ''}" data-ttog="${x.id}" aria-label="Toggle task">${x.done ? '✓' : ''}</button>
              <span class="task-text ${x.done ? 'done' : ''}">${esc(x.text)}${x.phaseId ? ' <span class="cat-pill">Workshop</span>' : ''}</span>
              <button type="button" class="icon-btn danger" data-tdel="${x.id}" aria-label="Delete task">×</button>
            </div>`).join('')}</div>`;
        }).join('') : `<div class="empty-state"><p class="body-text">No tasks for this day yet.</p><button type="button" id="focusTaskSeed" class="btn-primary">Add a task</button></div>`}
      </section>

      <p class="group-label">Log</p>
      <section class="bento-card card-pad">
        <div class="section-head"><h3>Learning log</h3><button type="button" id="logLearnBtn" class="btn-primary">Log a session</button></div>
        ${state.learningLog.length ? state.learningLog.slice().reverse().slice(0, 6).map((l) => `
          <div class="goal-card">
            <div class="dl-row"><strong>${esc(l.minutes)} min</strong><span class="muted">${fmtDateNice(l.date)}</span></div>
            <p class="body-text">${esc(l.takeaway)}</p>
          </div>`).join('') : `<p class="muted">Track reading, courses, or skill practice sessions here.</p>`}
      </section>

      <section class="bento-card card-pad">
        <div class="section-head"><h3>Sleep</h3><span class="muted">Optional</span></div>
        <div class="form-row-2">
          <div><label class="field-label" for="bedInp">Bedtime</label><input id="bedInp" type="time" class="input-base" value="${esc(sleepToday.bedtime || '')}"/></div>
          <div><label class="field-label" for="wakeInp">Wake time</label><input id="wakeInp" type="time" class="input-base" value="${esc(sleepToday.wakeTime || '')}"/></div>
        </div>
        <button type="button" id="saveSleepBtn" class="btn-soft">Save sleep times</button>
      </section>

      <section class="bento-card card-pad">
        <div class="section-head"><h3>Journal</h3><span id="noteHint" class="muted">Auto-saved</span></div>
        <textarea id="noteArea" rows="3" class="input-base" placeholder="Write freely...">${esc(state.notes[selectedDate] || '')}</textarea>
      </section>
    `;

    c.querySelectorAll('[data-dpick]').forEach((b) => { b.onclick = () => { selectedDate = b.dataset.dpick; render(); }; });
    c.querySelector('#pomoToggle').onclick = () => {
      if (t.running) { t.remainingSec = getTimerRemainingSec(); t.running = false; t.endAt = null; }
      else { t.endAt = Date.now() + (t.remainingSec || t.durationSec) * 1000; t.running = true; timerFinishedShown = false; }
      saveState(); ensureTimerLoop(); render();
    };
    c.querySelector('#pomoEditBtn').onclick = openTimerEditModal;
    c.querySelectorAll('[data-pmin]').forEach((b) => {
      b.onclick = () => {
        const mins = Number(b.dataset.pmin);
        t.mode = 'focus'; t.focusMinutes = mins; t.durationSec = mins * 60; t.remainingSec = mins * 60; t.running = false; t.endAt = null;
        saveState(); ensureTimerLoop(); render(); showToast(`Focus set to ${mins} min`);
      };
    });
    c.querySelector('#pomoMode').onclick = () => {
      t.mode = t.mode === 'focus' ? 'break' : 'focus';
      const mins = t.mode === 'focus' ? (Number(t.focusMinutes) || 25) : (Number(t.breakMinutes) || 5);
      t.durationSec = mins * 60; t.remainingSec = t.durationSec; t.running = false; t.endAt = null;
      saveState(); ensureTimerLoop(); render();
    };
    c.querySelector('#pomoReset').onclick = () => { t.remainingSec = t.durationSec; t.running = false; t.endAt = null; saveState(); ensureTimerLoop(); render(); };
    c.querySelector('#taskForm').onsubmit = (e) => {
      e.preventDefault(); const text = c.querySelector('#taskInp').value.trim(); if (!text) return;
      state.tasks.push({ id: uid(), date: selectedDate, text, slot: c.querySelector('#taskSlot').value, done: false });
      saveState(); render(); showToast('Task added');
    };
    const fs = c.querySelector('#focusTaskSeed'); if (fs) fs.onclick = () => { c.querySelector('#taskInp').focus(); };
    c.querySelectorAll('[data-ttog]').forEach((b) => { b.onclick = () => { const x = state.tasks.find((z) => z.id === b.dataset.ttog); if (x) { x.done = !x.done; saveState(); render(); } }; });
    c.querySelectorAll('[data-tdel]').forEach((b) => {
      b.onclick = () => {
        const idx = state.tasks.findIndex((x) => x.id === b.dataset.tdel); if (idx === -1) return;
        const removed = state.tasks.splice(idx, 1)[0];
        saveState(); render();
        showToast('Task removed', () => { state.tasks.splice(idx, 0, removed); saveState(); render(); });
      };
    });
    c.querySelector('#logLearnBtn').onclick = () => openLearningModal(0);
    c.querySelector('#saveSleepBtn').onclick = () => {
      state.sleep[selectedDate] = { bedtime: c.querySelector('#bedInp').value, wakeTime: c.querySelector('#wakeInp').value };
      saveState(); showToast('Sleep times saved');
    };
    c.querySelector('#noteArea').oninput = (e) => { state.notes[selectedDate] = e.target.value; saveState(); c.querySelector('#noteHint').textContent = 'Saved'; };
  }

  /* ── 5. PLAN (Week + Time blocks, Month, Workshop, Family, ICS Export) ── */
  function exportIcs() {
    const pad = (n) => String(n).padStart(2, '0');
    const dtIcs = (dateKey, hourFloat) => {
      const d = fromKey(dateKey), hh = Math.floor(hourFloat), mm = Math.round((hourFloat - hh) * 60);
      return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(hh)}${pad(mm)}00`;
    };
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dayflow//Personal Planner//EN'];
    state.blocks.forEach((b) => {
      lines.push('BEGIN:VEVENT', `UID:${b.id}@dayflow`, `DTSTART:${dtIcs(b.date, b.start)}`, `DTEND:${dtIcs(b.date, b.start + b.duration)}`, `SUMMARY:${String(b.title).replace(/[\r\n]/g, ' ')}`, 'END:VEVENT');
    });
    if (state.workshop && state.workshop.openingDate) {
      const d = state.workshop.openingDate.replace(/-/g, '');
      lines.push('BEGIN:VEVENT', 'UID:workshop-opening@dayflow', `DTSTART;VALUE=DATE:${d}`, `SUMMARY:${state.workshop.title} Opening`, 'END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
    a.download = `dayflow-schedule-${TODAY}.ics`;
    a.click();
    showToast('Calendar .ics exported');
  }

  function renderPlan(c) {
    if (planView === 'week') planView = 'month';
    const dayBlocks = blocksForDate(selectedDate);
    let body = '';
    if (planView === 'month') {
      const y = calendarMonth.getFullYear(), m = calendarMonth.getMonth(), first = new Date(y, m, 1);
      const off = (first.getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate();
      const cells = [...Array(off).fill(null), ...Array.from({ length: dim }, (_, i) => toKey(new Date(y, m, i + 1)))];

      const selHabits = state.habits.filter((h) => h.log && h.log[selectedDate]);
      const selTasks = state.tasks.filter((t) => t.date === selectedDate || t.dueDate === selectedDate);
      const selMood = state.moods && state.moods[selectedDate];
      const selDt = fromKey(selectedDate);

      body = `
        <section class="bento-card card-pad cal-card">
          <div class="cal-header">
            <h3 class="cal-month-title">${first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3>
            <div class="cal-nav">
              <button type="button" id="prevMo" class="cal-nav-btn" aria-label="Previous month">‹</button>
              <button type="button" id="nextMo" class="cal-nav-btn" aria-label="Next month">›</button>
            </div>
          </div>
          <div class="cal-weekdays">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d) => `<div>${d}</div>`).join('')}</div>
          <div class="cal-days">${cells.map((k) => k ? `<button type="button" class="cal-day ${k === selectedDate ? 'selected' : ''} ${k === TODAY ? 'today' : ''}" data-pday="${k}"><span class="tabular cal-day-num">${fromKey(k).getDate()}</span><span class="dot-row">${state.habits.some((h) => h.log && h.log[k]) ? '<span class="mini-dot" style="background:var(--cat-health);"></span>' : ''}${state.tasks.some((t) => t.date === k || t.dueDate === k) ? '<span class="mini-dot" style="background:var(--cat-growth);"></span>' : ''}${blocksForDate(k).length ? '<span class="mini-dot" style="background:var(--cat-mind);"></span>' : ''}</span></button>` : '<div></div>').join('')}</div>
        </section>

        <section class="bento-card card-pad plan-day-card">
          <div class="section-head">
            <div class="plan-day-head">
              <p class="eyebrow">${selectedDate === TODAY ? 'Today · ' : ''}${DAY_NAMES[selDt.getDay()]}</p>
              <h3>${fmtDateLong(selectedDate)}</h3>
            </div>
            <div class="btn-group">
              <button type="button" id="exportIcsBtn" class="btn-soft">Export .ics</button>
              <button type="button" id="addBlkBtn" class="btn-primary">+ Block</button>
            </div>
          </div>

          <div class="plan-day-summary">
            <span class="cat-pill"><span class="cat-dot" style="background:var(--cat-health);"></span>${selHabits.length} ${selHabits.length === 1 ? 'habit' : 'habits'}</span>
            <span class="cat-pill"><span class="cat-dot" style="background:var(--cat-growth);"></span>${selTasks.length} ${selTasks.length === 1 ? 'task' : 'tasks'}</span>
            <span class="cat-pill"><span class="cat-dot" style="background:var(--cat-mind);"></span>${dayBlocks.length} ${dayBlocks.length === 1 ? 'block' : 'blocks'}</span>
            ${selMood && selMood.score ? `<span class="cat-pill">${MOOD_META[selMood.score - 1].face} ${MOOD_META[selMood.score - 1].label}</span>` : ''}
          </div>

          ${selHabits.length ? `<div class="plan-subsec">
            <p class="eyebrow">Completed habits</p>
            <div class="plan-chip-row">${selHabits.map((h) => `<span class="plan-act-chip"><span class="cat-dot" style="background:${CAT_VARS[h.category] || CAT_VARS.Health};"></span>${esc(h.name)}</span>`).join('')}</div>
          </div>` : ''}

          ${selTasks.length ? `<div class="plan-subsec">
            <p class="eyebrow">Tasks</p>
            <div class="plan-task-list">${selTasks.map((t) => `<div class="plan-task-row ${t.done ? 'done' : ''}"><span class="plan-task-check">${t.done ? '✓' : '○'}</span><span>${esc(t.text || t.title || '')}</span></div>`).join('')}</div>
          </div>` : ''}

          <div class="plan-subsec">
            <p class="eyebrow">Day timeline</p>
            ${renderTimelineHtml(dayBlocks, selectedDate)}
          </div>
        </section>`;
    } else if (planView === 'workshop') {
      const ws = state.workshop;
      body = `
        <section class="bento-card card-pad">
          <div class="section-head">
            <div><p class="eyebrow">Countdown: ${daysUntil(ws.openingDate)} days</p><h3>${esc(ws.title)}</h3></div>
            <button type="button" id="editWsBtn" class="btn-soft">Edit date</button>
          </div>
          ${ws.phases.map((ph) => `
            <div class="goal-card">
              <div class="goal-top">
                <div><strong>${esc(ph.name)}</strong><p class="muted">Deadline: ${esc(ph.deadline)}</p></div>
                <button type="button" class="btn-soft" data-wtask="${ph.id}">+ Task</button>
              </div>
              <p class="muted">Milestones: ${esc((ph.milestones || []).join(' · '))}</p>
              ${(ph.checklist || []).map((ci) => `<button type="button" class="btn-soft" style="width:100%;justify-content:flex-start;" data-wchk="${ph.id}:${ci.id}">${ci.done ? '✓ ' : '○ '}${esc(ci.text)}</button>`).join('')}
            </div>`).join('')}
        </section>`;
    } else {
      body = `
        <section class="bento-card card-pad">
          <div class="section-head">
            <div><p class="eyebrow">Family</p><h3>Family moments</h3></div>
            <div class="btn-group">
              <button type="button" id="yearEndFamBtn" class="btn-soft">Year-End</button>
              <button type="button" id="addFamBtn" class="btn-primary">Log a family moment</button>
            </div>
          </div>
          <p class="muted">Protected Family time blocks cannot be overwritten in Time blocks.</p>
          ${state.familyMoments.length ? state.familyMoments.slice().reverse().map((fm) => `
            <div class="goal-card">
              <div class="dl-row"><strong>${fmtDateNice(fm.date)}</strong>${fm.photoName ? `<span class="cat-pill">${esc(fm.photoName)}</span>` : ''}</div>
              <p class="body-text">${esc(fm.note)}</p>
            </div>`).join('') : `<div class="empty-state"><p class="body-text">No family moments saved yet.</p><button type="button" id="addFamEmpty" class="btn-primary">Log a family moment</button></div>`}
        </section>`;
    }

    c.innerHTML = `
      <div class="seg-bar">
        ${[['month','Month'],['workshop','Workshop'],['family','Family']].map(([id, l]) => `<button type="button" class="seg-btn ${planView === id ? 'active' : ''}" data-pv="${id}">${l}</button>`).join('')}
      </div>
      ${body}
    `;

    c.querySelectorAll('[data-pv]').forEach((b) => { b.onclick = () => { planView = b.dataset.pv; render(); }; });
    c.querySelectorAll('[data-pday]').forEach((b) => { b.onclick = () => { selectedDate = b.dataset.pday; render(); }; });
    const ei = c.querySelector('#exportIcsBtn'); if (ei) ei.onclick = exportIcs;
    const ab = c.querySelector('#addBlkBtn'); if (ab) ab.onclick = () => openBlockModal(9);
    c.querySelectorAll('[data-tl-add]').forEach((b) => { b.onclick = () => openBlockModal(Number(b.dataset.tlAdd)); });
    c.querySelectorAll('[data-tl-sleep]').forEach((el) => { el.onclick = openSleepModal; });
    c.querySelectorAll('[data-btog]').forEach((b) => { b.onclick = () => { const blk = state.blocks.find((x) => x.id === b.dataset.btog); if (blk) { blk.done = !blk.done; saveState(); render(); } }; });
    c.querySelectorAll('[data-bdet]').forEach((el) => { el.onclick = () => openBlockDetailModal(el.dataset.bdet); });
    c.querySelectorAll('[data-bdel]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); state.blocks = state.blocks.filter((x) => x.id !== b.dataset.bdel); saveState(); render(); showToast('Block removed'); }; });
    const pm = c.querySelector('#prevMo'); if (pm) pm.onclick = () => { calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1); render(); };
    const nm = c.querySelector('#nextMo'); if (nm) nm.onclick = () => { calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1); render(); };
    const ew = c.querySelector('#editWsBtn'); if (ew) ew.onclick = openWorkshopDateModal;
    c.querySelectorAll('[data-wtask]').forEach((b) => { b.onclick = () => openWorkshopTaskModal(b.dataset.wtask); });
    c.querySelectorAll('[data-wchk]').forEach((b) => {
      b.onclick = () => {
        const [pid, cid] = b.dataset.wchk.split(':');
        const ph = state.workshop.phases.find((x) => x.id === pid);
        const ci = ph && ph.checklist.find((x) => x.id === cid);
        if (ci) { ci.done = !ci.done; saveState(); render(); }
      };
    });
    const af = c.querySelector('#addFamBtn'); if (af) af.onclick = openFamilyMomentModal;
    const afe = c.querySelector('#addFamEmpty'); if (afe) afe.onclick = openFamilyMomentModal;
    const ye = c.querySelector('#yearEndFamBtn'); if (ye) ye.onclick = openYearEndFamilyModal;
  }

  /* ── 6. SETTINGS (Appearance, Reminders, Data, Advanced collapsed) ── */
  function scheduleReminderBridge(label, timeStr) {
    const [hh, mm] = (timeStr || '08:00').split(':').map(Number);
    const dt = new Date();
    dt.setHours(hh || 8, mm || 0, 0, 0);
    if (dt.getTime() <= Date.now()) dt.setDate(dt.getDate() + 1);
    if (window.DayflowNative && typeof window.DayflowNative.scheduleReminder === 'function') {
      window.DayflowNative.scheduleReminder('Dayflow', label, dt.toISOString());
      return true;
    }
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
    return false;
  }

  function renderSettings(c) {
    const r = state.reminders;
    c.innerHTML = `
      <section class="bento-card card-pad">
        <div class="section-head"><h2>Appearance</h2></div>
        <div class="theme-grid">
          <button type="button" class="theme-card ${settings.theme === 'paper' ? 'active' : ''}" data-th="paper">
            <div class="theme-preview" style="background:#f6f4ef;"><i style="background:#0e7490;"></i><i style="background:#6366f1;"></i></div>
            <strong>Paper Light</strong>
          </button>
          <button type="button" class="theme-card ${settings.theme === 'obsidian' ? 'active' : ''}" data-th="obsidian">
            <div class="theme-preview" style="background:#080c12;"><i style="background:#06b6d4;"></i><i style="background:#818cf8;"></i></div>
            <strong>Obsidian Dark</strong>
          </button>
        </div>
        <button type="button" id="calmToggleBtn" class="toggle-row ${settings.calm ? 'on' : ''}">
          <span>Calm mode (minimal color, no glow, no XP)</span>
          <span class="toggle-switch" aria-hidden="true"></span>
        </button>
      </section>

      <section class="bento-card card-pad">
        <div class="section-head"><h3>Reminders</h3></div>
        <p class="muted">Timed background alerts work in the Android app only.</p>
        <button type="button" id="toggleMornRem" class="toggle-row ${r.morningEnabled ? 'on' : ''}"><span>Morning reminder</span><span class="toggle-switch" aria-hidden="true"></span></button>
        <button type="button" id="toggleEveRem" class="toggle-row ${r.eveningEnabled ? 'on' : ''}"><span>Evening check-in</span><span class="toggle-switch" aria-hidden="true"></span></button>
        <button type="button" id="toggleFocusAlert" class="toggle-row ${r.focusAlert !== false ? 'on' : ''}"><span>Focus timer alert</span><span class="toggle-switch" aria-hidden="true"></span></button>
        <div class="form-row-2">
          <div><label class="field-label" for="remMorn">Morning time</label><input id="remMorn" type="time" class="input-base" value="${esc(r.morningTime)}"/></div>
          <div><label class="field-label" for="remEve">Evening time</label><input id="remEve" type="time" class="input-base" value="${esc(r.eveningTime)}"/></div>
        </div>
        <div class="btn-group">
          <button type="button" id="saveRemBtn" class="btn-primary">Save reminders</button>
          <button type="button" id="testNotifBtn" class="btn-soft">Test alert</button>
        </div>
      </section>

      <section class="bento-card card-pad">
        <div class="section-head"><h3>Data</h3></div>
        <p class="muted">Last local snapshot: ${esc(state.lastBackupDate || 'Never')}. Stays on this device — Export JSON to keep a copy elsewhere.</p>
        <div class="btn-group">
          <button type="button" id="exportBtn" class="btn-soft">Export JSON</button>
          <label class="btn-soft" style="cursor:pointer;">Import JSON<input id="importInp" type="file" accept="application/json" class="hidden"/></label>
          <button type="button" id="resetBtn" class="btn-danger">Start Fresh</button>
        </div>
      </section>

      <details class="adv-box bento-card" id="advDetails" ${settingsAdvOpen ? 'open' : ''}>
        <summary>Advanced</summary>
        <div class="adv-body">
          <p class="muted">Runtime: ${window.DayflowNative ? 'Android APK Native' : 'Web / PWA'}</p>
          <p class="muted tabular">Installed version: v${esc(APP_VERSION)} (Build ${APP_BUILD})</p>
          <div class="btn-group">
            <button type="button" id="editProfBtn" class="btn-soft">Edit Name</button>
            <button type="button" id="replaySetupBtn" class="btn-soft">Replay setup</button>
          </div>
          <p class="muted">${esc(updateState.msg)}</p>
          ${updateState.status === 'available' && updateState.latest ? `<button type="button" id="installUpdBtn" class="btn-primary">Download &amp; Install APK</button>` : ''}
          <button type="button" id="checkUpdBtn" class="btn-primary">${updateState.status === 'checking' ? 'Checking...' : 'Check for Updates'}</button>
          <label class="field-label" for="updUrlInp">Update manifest URL (version.json)</label>
          <input id="updUrlInp" type="url" class="input-base" value="${esc(getUpdateUrl())}"/>
          <button type="button" id="saveUpdUrlBtn" class="btn-soft">Save URL</button>
        </div>
      </details>
    `;

    c.querySelectorAll('[data-th]').forEach((b) => { b.onclick = () => { settings.theme = b.dataset.th; applySettings(); render(); }; });
    c.querySelector('#calmToggleBtn').onclick = () => { settings.calm = !settings.calm; applySettings(); render(); };
    c.querySelector('#toggleMornRem').onclick = () => { state.reminders.morningEnabled = !state.reminders.morningEnabled; saveState(); render(); };
    c.querySelector('#toggleEveRem').onclick = () => { state.reminders.eveningEnabled = !state.reminders.eveningEnabled; saveState(); render(); };
    c.querySelector('#toggleFocusAlert').onclick = () => { state.reminders.focusAlert = state.reminders.focusAlert === false ? true : false; saveState(); render(); };
    c.querySelector('#testNotifBtn').onclick = () => {
      if (window.DayflowNative && typeof window.DayflowNative.requestNotificationPermission === 'function') {
        try { window.DayflowNative.requestNotificationPermission(); } catch (e) {}
      }
      triggerFocusAlert('Test alert from Dayflow — notifications are working!');
      showToast('Test alert sent');
    };
    c.querySelector('#saveRemBtn').onclick = () => {
      state.reminders.morningTime = c.querySelector('#remMorn').value || '08:00';
      state.reminders.eveningTime = c.querySelector('#remEve').value || '20:30';
      saveState();
      let scheduled = false;
      if (state.reminders.morningEnabled) {
        scheduled = scheduleReminderBridge('Time for your morning plan', state.reminders.morningTime) || scheduled;
      } else if (window.DayflowNative && typeof window.DayflowNative.cancelReminder === 'function') {
        try { window.DayflowNative.cancelReminder('Dayflow', 'Time for your morning plan'); } catch (e) {}
      }
      if (state.reminders.eveningEnabled) {
        scheduled = scheduleReminderBridge('Evening check-in', state.reminders.eveningTime) || scheduled;
      } else if (window.DayflowNative && typeof window.DayflowNative.cancelReminder === 'function') {
        try { window.DayflowNative.cancelReminder('Dayflow', 'Evening check-in'); } catch (e) {}
      }
      showToast(scheduled ? 'Reminders scheduled' : (window.DayflowNative ? 'Saved' : 'Saved. Timed alerts work in the Android app only.'));
    };
    c.querySelector('#exportBtn').onclick = () => {
      state.lastBackupDate = TODAY; saveState();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
      a.download = `dayflow-backup-${TODAY}.json`; a.click();
      render(); showToast('Backup exported');
    };
    c.querySelector('#importInp').onchange = (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const d = JSON.parse(r.result);
          if (d && Array.isArray(d.habits) && confirm('Replace all current data with this backup?')) { state = migrateState(d); saveState(); render(); showToast('Backup imported'); }
        } catch { showToast('Invalid JSON file'); }
      };
      r.readAsText(f);
    };
    c.querySelector('#resetBtn').onclick = () => {
      if (!confirm('Erase all Dayflow data on this device? Export a backup first to keep it.')) return;
      try { localStorage.removeItem(WELCOME_KEY); } catch (e) {}
      state = defaultState(); selectedDate = TODAY; saveState(); showWelcome();
    };
    c.querySelector('#editProfBtn').onclick = openNameModal;
    c.querySelector('#replaySetupBtn').onclick = showWelcome;
    c.querySelector('#saveUpdUrlBtn').onclick = () => { setUpdateUrl(c.querySelector('#updUrlInp').value.trim()); showToast('URL saved'); };
    const advEl = c.querySelector('#advDetails');
    if (advEl) advEl.addEventListener('toggle', () => { settingsAdvOpen = advEl.open; });
    c.querySelector('#checkUpdBtn').onclick = async () => {
      settingsAdvOpen = true;
      updateState = { status: 'checking', msg: 'Checking release server...', latest: null }; render();
      try {
        const res = await fetch(`${getUpdateUrl()}?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (Number(data.build || 0) > APP_BUILD && data.apkUrl) updateState = { status: 'available', msg: 'Update available.', latest: data };
        else updateState = { status: 'latest', msg: 'You are on the latest version.', latest: null };
      } catch (e) { updateState = { status: 'error', msg: 'Could not reach update server.', latest: null }; }
      settingsAdvOpen = true;
      render();
    };
    const ib = c.querySelector('#installUpdBtn');
    if (ib && updateState.latest?.apkUrl) {
      ib.onclick = () => {
        if (window.DayflowNative && typeof window.DayflowNative.downloadAndInstallApk === 'function') {
          window.DayflowNative.downloadAndInstallApk(updateState.latest.apkUrl); showToast('Downloading APK...');
        } else window.open(updateState.latest.apkUrl, '_blank', 'noopener');
      };
    }
  }

  /* ── Modals ── */
  function openQuickAdd() {
    openModal(`<div class="section-head"><h3>Quick Add</h3><button type="button" id="closeM" class="icon-btn" aria-label="Close">×</button></div>
      <div class="stack-sm">
        <button type="button" class="qa-item" id="qaH">New Habit</button>
        <button type="button" class="qa-item" id="qaG">New Goal</button>
        <button type="button" class="qa-item" id="qaL">Log Learning Session</button>
        <button type="button" class="qa-item" id="qaF">Log Family Moment</button>
        <button type="button" class="qa-item" id="qaB">Schedule Time Block</button>
      </div>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelector('#qaH').onclick = openHabitModal;
      m.querySelector('#qaG').onclick = () => openGoalModal(null);
      m.querySelector('#qaL').onclick = () => openLearningModal(0);
      m.querySelector('#qaF').onclick = openFamilyMomentModal;
      m.querySelector('#qaB').onclick = () => openBlockModal(10);
    });
  }

  function openEnergyModal(idx) {
    const dayName = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][idx];
    const cur = state.energy[idx] || 3;
    openModal(`<div class="section-head"><h3>Energy on ${dayName}</h3><button type="button" id="closeM" class="icon-btn" aria-label="Close">×</button></div>
      <p class="muted">Pick your energy level from 1 (low) to 5 (high).</p>
      <div class="mood-row">${[1,2,3,4,5].map((n) => `<button type="button" class="mood-btn ${cur === n ? 'active' : ''}" data-ev="${n}"><strong>${n}</strong></button>`).join('')}</div>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelectorAll('[data-ev]').forEach((b) => { b.onclick = () => { state.energy[idx] = Number(b.dataset.ev); saveState(); closeModal(); render(); }; });
    });
  }

  function openLibraryModal() {
    openModal(`<div class="section-head"><h3>Habit Library</h3><button type="button" id="closeM" class="icon-btn" aria-label="Close">×</button></div>
      <div class="stack-sm">${HABIT_LIBRARY.map((h, i) => `<button type="button" class="qa-item" data-lib="${i}"><div><strong>${esc(h.name)}</strong><div class="muted">${esc(h.sub)} · ${h.category}</div></div></button>`).join('')}</div>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelectorAll('[data-lib]').forEach((b) => {
        b.onclick = () => { state.habits.push({ id: `h_${uid()}`, ...HABIT_LIBRARY[Number(b.dataset.lib)], log: {}, restDays: {}, freezesUsed: [] }); saveState(); closeModal(); render(); showToast('Habit added'); };
      });
    });
  }

  function openHabitModal() {
    openModal(`<div class="section-head"><h3>New Habit</h3><button type="button" id="closeM" class="icon-btn" aria-label="Close">×</button></div>
      <form id="hForm" class="stack-sm">
        <div><label class="field-label">Name</label><input id="hName" class="input-base" required placeholder="e.g. Read 20 pages"/></div>
        <div class="form-row-2">
          <div><label class="field-label">Category</label><select id="hCat" class="input-base"><option>Health</option><option>Mind</option><option>Growth</option></select></div>
          <div><label class="field-label">Goal increment</label><input id="hAmt" type="number" min="1" value="1" class="input-base"/></div>
        </div>
        <div class="form-row-2">
          <div><label class="field-label">Schedule</label><select id="hType" class="input-base"><option value="weekdays">Every day</option><option value="weekly">Weekly target</option></select></div>
          <div><label class="field-label">Times/week</label><input id="hWt" type="number" min="1" max="7" value="3" class="input-base"/></div>
        </div>
        <div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Create</button></div></div>
      </form>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#hForm').onsubmit = (e) => {
        e.preventDefault();
        state.habits.push({
          id: `h_${uid()}`, name: m.querySelector('#hName').value.trim(), sub: 'Daily habit',
          category: m.querySelector('#hCat').value, goalUnitAmount: Number(m.querySelector('#hAmt').value) || 1,
          scheduleType: m.querySelector('#hType').value, weekdays: [0,1,2,3,4,5,6], weeklyTarget: Number(m.querySelector('#hWt').value) || 3,
          log: {}, restDays: {}, freezesUsed: [],
        });
        saveState(); closeModal(); activeTab = 'habits'; render(); showToast('Habit created');
      };
    });
  }

  function openHabitDetailModal(hid) {
    const h = state.habits.find((x) => x.id === hid); if (!h) return;
    const cur = computeHabitStreak(h), best = computeBestStreak(h), rate = completionRate30(h);
    const mon = getMonday(TODAY);
    const freezeUsed = Array.isArray(h.freezesUsed) && h.freezesUsed.includes(mon);
    const restToday = Boolean(h.restDays && h.restDays[TODAY]);
    const hm = Array.from({ length: 90 }, (_, i) => {
      const d = addDays(TODAY, i - 89);
      const done = Boolean(h.log && h.log[d]);
      const lv = done ? 4 : (h.restDays && h.restDays[d]) ? 1 : 0;
      return `<span class="hm-sq lvl-${lv}" title="${d}: ${done ? 'Done' : 'Missed'}"></span>`;
    }).join('');
    openModal(`<div class="section-head"><h3>${esc(h.name)}</h3><button type="button" id="closeM" class="icon-btn" aria-label="Close">×</button></div>
      <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr);">
        <div class="kpi-tile"><span class="eyebrow">Current</span><strong>${cur}d</strong></div>
        <div class="kpi-tile"><span class="eyebrow">Best</span><strong>${best}d</strong></div>
        <div class="kpi-tile"><span class="eyebrow">30d Rate</span><strong>${rate}%</strong></div>
      </div>
      <div><span class="eyebrow">90-Day Heatmap</span><div class="heatmap-scroll" style="margin-top:6px;"><div class="heatmap-matrix">${hm}</div></div></div>
      <div class="btn-group">
        <button type="button" id="restBtn" class="btn-soft">${restToday ? 'Undo rest day' : 'Mark rest day'}</button>
        <button type="button" id="freezeBtn" class="btn-soft" ${freezeUsed ? 'disabled' : ''}>${freezeUsed ? 'Freeze used this week' : 'Use streak freeze'}</button>
        <button type="button" id="editHBtn" class="btn-soft">Edit</button>
        <button type="button" id="archHBtn" class="btn-soft">${h.archived ? 'Restore' : 'Archive'}</button>
        <button type="button" id="delHBtn" class="btn-danger">Delete</button>
      </div>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelector('#restBtn').onclick = () => { h.restDays = h.restDays || {}; h.restDays[TODAY] = !restToday; saveState(); closeModal(); render(); showToast(restToday ? 'Rest day removed' : 'Rest day marked'); };
      m.querySelector('#freezeBtn').onclick = () => { h.freezesUsed = h.freezesUsed || []; if (!h.freezesUsed.includes(mon)) h.freezesUsed.push(mon); saveState(); closeModal(); render(); showToast('Streak freeze applied'); };
      m.querySelector('#editHBtn').onclick = () => openHabitEditModal(h);
      m.querySelector('#archHBtn').onclick = () => { h.archived = !h.archived; saveState(); closeModal(); render(); showToast(h.archived ? 'Habit archived' : 'Habit restored'); };
      m.querySelector('#delHBtn').onclick = () => { if (!confirm('Delete this habit and its history?')) return; state.habits = state.habits.filter((x) => x.id !== hid); saveState(); closeModal(); render(); showToast('Habit deleted'); };
    });
  }

  function openHabitEditModal(h) {
    openModal(`<div class="section-head"><h3>Edit Habit</h3><button type="button" id="closeM" class="icon-btn" aria-label="Close">×</button></div>
      <form id="heForm" class="stack-sm">
        <div><label class="field-label">Name</label><input id="heName" class="input-base" required value="${esc(h.name)}"/></div>
        <div class="form-row-2">
          <div><label class="field-label">Category</label><select id="heCat" class="input-base"><option ${h.category==='Health'?'selected':''}>Health</option><option ${h.category==='Mind'?'selected':''}>Mind</option><option ${h.category==='Growth'?'selected':''}>Growth</option></select></div>
          <div><label class="field-label">Goal increment</label><input id="heAmt" type="number" min="1" class="input-base" value="${Number(h.goalUnitAmount)||1}"/></div>
        </div>
        <div class="form-row-2">
          <div><label class="field-label">Schedule</label><select id="heType" class="input-base"><option value="weekdays" ${h.scheduleType!=='weekly'?'selected':''}>Every day</option><option value="weekly" ${h.scheduleType==='weekly'?'selected':''}>Weekly target</option></select></div>
          <div><label class="field-label">Times/week</label><input id="heWt" type="number" min="1" max="7" class="input-base" value="${Number(h.weeklyTarget)||3}"/></div>
        </div>
        <div class="modal-footer"><span></span><button type="submit" class="btn-primary">Save</button></div>
      </form>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelector('#heForm').onsubmit = (e) => {
        e.preventDefault();
        h.name = m.querySelector('#heName').value.trim();
        h.category = m.querySelector('#heCat').value;
        h.goalUnitAmount = Number(m.querySelector('#heAmt').value) || 1;
        h.scheduleType = m.querySelector('#heType').value;
        h.weeklyTarget = Number(m.querySelector('#heWt').value) || 3;
        saveState(); closeModal(); render(); showToast('Habit updated');
      };
    });
  }

  function openGoalModal(gid) {
    const g = gid ? state.goals.find((x) => x.id === gid) : null;
    openModal(`<div class="section-head"><h3>${g ? 'Edit Goal' : 'New Goal'}</h3><button type="button" id="closeM" class="icon-btn" aria-label="Close">×</button></div>
      <form id="gForm" class="stack-sm">
        <div><label class="field-label">Title</label><input id="gTitle" class="input-base" required value="${esc(g ? g.title : '')}" placeholder="e.g. Read 12 books"/></div>
        <div class="form-row-2">
          <div><label class="field-label">Target</label><input id="gTarget" type="number" min="1" class="input-base" value="${g ? g.target : 30}"/></div>
          <div><label class="field-label">Unit</label><input id="gUnit" class="input-base" value="${esc(g ? g.unit : 'pages')}"/></div>
        </div>
        <div><label class="field-label">Deadline</label><input id="gDead" type="date" class="input-base" value="${esc(g ? (g.deadline || '2027-12-31') : '2027-12-31')}"/></div>
        ${state.habits.length ? `<div><span class="field-label">Link habits (auto-advance goal)</span><div class="stack-sm">${state.habits.map((h) => `<label style="display:flex;align-items:center;gap:8px;min-height:36px;"><input type="checkbox" name="lh" value="${h.id}" ${g && (g.linkedHabitIds || []).includes(h.id) ? 'checked' : ''}/> <span>${esc(h.name)}</span></label>`).join('')}</div></div>` : ''}
        <div class="modal-footer">
          <div class="btn-group">${g ? `<button type="button" id="archG" class="btn-soft">Archive</button><button type="button" id="delG" class="btn-danger">Delete</button>` : ''}</div>
          <button type="submit" class="btn-primary">Save</button>
        </div>
      </form>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      const ag = m.querySelector('#archG'); if (ag) ag.onclick = () => { g.archived = true; saveState(); closeModal(); render(); showToast('Goal archived'); };
      const dg = m.querySelector('#delG'); if (dg) dg.onclick = () => { if (!confirm('Delete this goal?')) return; state.goals = state.goals.filter((x) => x.id !== gid); saveState(); closeModal(); render(); showToast('Goal deleted'); };
      m.querySelector('#gForm').onsubmit = (e) => {
        e.preventDefault();
        const linked = Array.from(m.querySelectorAll('input[name="lh"]:checked')).map((i) => i.value);
        if (g) {
          g.title = m.querySelector('#gTitle').value.trim();
          g.target = Number(m.querySelector('#gTarget').value) || 1;
          g.unit = m.querySelector('#gUnit').value.trim() || 'steps';
          g.deadline = m.querySelector('#gDead').value;
          g.linkedHabitIds = linked;
        } else {
          state.goals.push({
            id: `g_${uid()}`, title: m.querySelector('#gTitle').value.trim(), current: 0,
            target: Number(m.querySelector('#gTarget').value) || 30, unit: m.querySelector('#gUnit').value.trim() || 'steps',
            category: 'Growth', deadline: m.querySelector('#gDead').value || '2027-12-31',
            milestones: [{ q:'Q1', text:'Start', done:false }, { q:'Q2', text:'Midpoint', done:false }, { q:'Q3', text:'Steady', done:false }, { q:'Q4', text:'Finish', done:false }],
            linkedHabitIds: linked, archived: false,
          });
        }
        saveState(); closeModal(); activeTab = 'habits'; render(); showToast('Goal saved');
      };
    });
  }

  const BLOCK_ICONS = ['⏱','💼','💪','📚','🧘','🏠','🍽️','🛠️','📞','🎨','🚗','🌙'];
  const BLOCK_COLORS = [
    { hex: '#06b6d4', name: 'Cyan' },
    { hex: '#6366f1', name: 'Indigo' },
    { hex: '#10b981', name: 'Green' },
    { hex: '#f59e0b', name: 'Amber' },
    { hex: '#f43f5e', name: 'Rose' },
    { hex: '#38bdf8', name: 'Sky' },
    { hex: '#8b5cf6', name: 'Violet' },
  ];
  const ALERT_OPTS = [
    { id: 'start',  label: 'At start of task', offsetMin: 0 },
    { id: 'before', label: '15m before start', offsetMin: -15 },
    { id: 'end',    label: 'At end of task',   offsetMin: null },
  ];

  function hrFloatToTimeInput(hrFloat) {
    const h = Math.max(0, Math.min(23, Math.floor(hrFloat)));
    const m = Math.max(0, Math.min(59, Math.round((hrFloat - Math.floor(hrFloat)) * 60)));
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  function timeInputToHrFloat(str) {
    if (!str || !str.includes(':')) return 9;
    const [h, m] = str.split(':').map(Number);
    return (h || 0) + (m || 0) / 60;
  }

  function scheduleBlockAlerts(block) {
    if (!block.alerts || !block.alerts.length) return;
    if (!window.DayflowNative || typeof window.DayflowNative.scheduleReminder !== 'function') return;
    const base = fromKey(block.date);
    const sh = Math.floor(block.start), sm = Math.round((block.start - sh) * 60);
    base.setHours(sh, sm, 0, 0);
    block.alerts.forEach((aid) => {
      const dt = new Date(base.getTime());
      let body = `Starting: ${block.title}`;
      if (aid === 'before') { dt.setMinutes(dt.getMinutes() - 15); body = `In 15 min: ${block.title}`; }
      else if (aid === 'end') { dt.setMinutes(dt.getMinutes() + Math.round(block.duration * 60)); body = `Finished: ${block.title}`; }
      if (dt.getTime() > Date.now()) {
        try { window.DayflowNative.scheduleReminder('Dayflow', body, dt.toISOString()); } catch (e) {}
      }
    });
  }

  function openBlockDetailModal(id) {
    const b = state.blocks.find((x) => x.id === id);
    if (!b) return;
    const subs = Array.isArray(b.subtasks) ? b.subtasks : [];
    openModal(`<div class="section-head"><h3>${esc(b.icon || '⏱')} ${esc(b.title)}</h3><button type="button" id="closeM" class="icon-btn" aria-label="Close">×</button></div>
      <p class="muted">${fmtDateNice(b.date)} · ${fmtRange(b.start, b.duration)}${b.repeat && b.repeat !== 'once' ? ` · ${esc(b.repeat)}` : ''}${b.protected ? ' · Protected' : ''}</p>
      ${b.notes ? `<div class="goal-card"><p class="body-text">${esc(b.notes)}</p></div>` : ''}
      ${subs.length ? `<div class="stack-sm"><span class="eyebrow">Subtasks</span>${subs.map((st, idx) => `<button type="button" class="btn-soft" style="width:100%;justify-content:flex-start;" data-stog="${idx}">${st.done ? '✓ ' : '○ '}${esc(st.text)}</button>`).join('')}</div>` : '<p class="muted">No subtasks added.</p>'}
      <div class="modal-footer">
        <button type="button" id="delBlkD" class="btn-danger">Delete</button>
        <button type="button" id="editBlkD" class="btn-primary">Edit</button>
      </div>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelectorAll('[data-stog]').forEach((btn) => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.stog);
          b.subtasks[idx].done = !b.subtasks[idx].done;
          saveState(); openBlockDetailModal(id); render();
        };
      });
      m.querySelector('#delBlkD').onclick = () => {
        if (!confirm('Delete this block?')) return;
        state.blocks = state.blocks.filter((x) => x.id !== id);
        saveState(); closeModal(); render(); showToast('Block deleted');
      };
      m.querySelector('#editBlkD').onclick = () => openBlockModal(b.start, b);
    });
  }

  function openBlockModal(hr, existing) {
    const isEdit = Boolean(existing);
    let selIcon = (existing && existing.icon) || '⏱';
    let selDur = (existing && Number(existing.duration)) || 1;
    let selColor = (existing && existing.color) || '#06b6d4';
    let selRepeat = (existing && existing.repeat) || ((existing && existing.recurringWeekly) ? 'weekly' : 'once');
    let selAlerts = existing && Array.isArray(existing.alerts) ? [...existing.alerts] : ['start'];
    let subtasks = existing && Array.isArray(existing.subtasks) ? existing.subtasks.map((x) => ({ ...x })) : [];

    // Recent unique blocks for one-tap suggestions
    const recents = [];
    const seenTitles = new Set();
    for (let i = state.blocks.length - 1; i >= 0 && recents.length < 3; i--) {
      const b = state.blocks[i];
      if (!seenTitles.has(b.title.toLowerCase())) {
        seenTitles.add(b.title.toLowerCase());
        recents.push(b);
      }
    }

    const durs = [[0.25,'15m'],[0.5,'30m'],[0.75,'45m'],[1,'1h'],[1.5,'1.5h'],[2,'2h']];
    const startVal = hrFloatToTimeInput(existing ? existing.start : (hr ?? 9));
    const dateVal = (existing && existing.date) || selectedDate;

    openModal(`<div class="section-head"><h3>${isEdit ? 'Edit Task' : 'New Task'}</h3><button type="button" id="closeM" class="icon-btn" aria-label="Close">×</button></div>
      <form id="bForm" class="stack-sm">
        <div class="st-title-row">
          <button type="button" id="iconPickBtn" class="st-icon-btn" aria-label="Choose icon">${selIcon}</button>
          <input id="bTitle" class="input-base" required value="${esc(existing ? existing.title : '')}" placeholder="Answer Emails, Work mode on..."/>
        </div>
        <div id="iconGrid" class="st-icon-grid hidden">
          ${BLOCK_ICONS.map((ic) => `<button type="button" class="st-ico-opt ${ic === selIcon ? 'active' : ''}" data-ic="${ic}">${ic}</button>`).join('')}
        </div>

        ${!isEdit && recents.length ? `<div class="st-recent-list">
          ${recents.map((r, ri) => `<button type="button" class="st-recent-item" data-rec="${ri}">
            <span class="st-recent-ico">${esc(r.icon || '⏱')}</span>
            <div><div class="st-recent-meta">${fmtRange(r.start, r.duration)} (${Math.round(r.duration * 60)}m)</div><div class="st-recent-title">${esc(r.title)}</div></div>
          </button>`).join('')}
        </div>` : ''}

        <div class="field-label" style="margin-top:4px;">When?</div>
        <div class="form-row-2">
          <input id="bTime" type="time" class="input-base" value="${startVal}" aria-label="Start time"/>
          <input id="bDate" type="date" class="input-base" value="${dateVal}" aria-label="Date"/>
        </div>

        <div class="field-label" style="margin-top:4px;">How long?</div>
        <div class="st-dur-bar">
          ${durs.map(([v, lbl]) => `<button type="button" class="st-dur-btn ${selDur === v ? 'active' : ''}" data-dur="${v}">${lbl}</button>`).join('')}
        </div>

        <div class="field-label" style="margin-top:4px;">What color?</div>
        <div class="st-color-row">
          ${BLOCK_COLORS.map((c) => `<button type="button" class="st-color-dot ${selColor === c.hex ? 'active' : ''}" data-col="${c.hex}" aria-label="${c.name}"><i style="background:${c.hex};"></i></button>`).join('')}
        </div>

        <div class="field-label" style="margin-top:4px;">How often?</div>
        <div class="seg-bar">
          ${[['once','Once'],['daily','Daily'],['weekly','Weekly'],['monthly','Monthly']].map(([id, lbl]) => `<button type="button" class="seg-btn ${selRepeat === id ? 'active' : ''}" data-rep="${id}">${lbl}</button>`).join('')}
        </div>

        <div class="field-label" style="margin-top:4px;">Needs alerts?</div>
        <div class="st-alert-list">
          ${ALERT_OPTS.map((a) => `<button type="button" class="st-alert-btn ${selAlerts.includes(a.id) ? 'active' : ''}" data-al="${a.id}"><span>🔔 ${a.label}</span><span>${selAlerts.includes(a.id) ? 'ON' : 'OFF'}</span></button>`).join('')}
        </div>

        <div class="field-label" style="margin-top:4px;">Any details?</div>
        <div class="st-detail-box">
          <button type="button" id="addSubBtn" class="st-sub-head">+ Add Subtask</button>
          <div id="subList" class="st-sub-list"></div>
          <textarea id="bNotes" class="st-notes-inp" rows="2" placeholder="Add notes, meeting links or phone numbers...">${esc(existing ? (existing.notes || '') : '')}</textarea>
        </div>

        <label style="display:flex;align-items:center;gap:8px;min-height:40px;"><input id="bProt" type="checkbox" ${existing && existing.protected ? 'checked' : ''}/><span>Protected (Family time — cannot be scheduled over)</span></label>
        <div class="modal-footer"><span></span><button type="submit" class="btn-primary" style="width:100%;">${isEdit ? 'Save Changes' : 'Create Task'}</button></div>
      </form>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;

      const renderSubs = () => {
        const box = m.querySelector('#subList');
        box.innerHTML = subtasks.map((st, idx) => `<div class="st-sub-row">
          <input type="text" class="input-base" data-sinp="${idx}" value="${esc(st.text)}" placeholder="Subtask step..." style="min-height:38px;"/>
          <button type="button" class="icon-btn danger" data-sdel="${idx}" style="width:38px;height:38px;" aria-label="Remove subtask">×</button>
        </div>`).join('');
        box.querySelectorAll('[data-sinp]').forEach((inp) => { inp.oninput = () => { subtasks[Number(inp.dataset.sinp)].text = inp.value; }; });
        box.querySelectorAll('[data-sdel]').forEach((btn) => { btn.onclick = () => { subtasks.splice(Number(btn.dataset.sdel), 1); renderSubs(); }; });
      };
      renderSubs();

      m.querySelector('#addSubBtn').onclick = () => { subtasks.push({ id: uid(), text: '', done: false }); renderSubs(); };

      const iconBtn = m.querySelector('#iconPickBtn');
      const iconGrid = m.querySelector('#iconGrid');
      iconBtn.onclick = () => iconGrid.classList.toggle('hidden');
      iconGrid.querySelectorAll('[data-ic]').forEach((b) => {
        b.onclick = () => {
          selIcon = b.dataset.ic; iconBtn.textContent = selIcon;
          iconGrid.querySelectorAll('[data-ic]').forEach((x) => x.classList.toggle('active', x === b));
          iconGrid.classList.add('hidden');
        };
      });

      m.querySelectorAll('[data-rec]').forEach((b) => {
        b.onclick = () => {
          const r = recents[Number(b.dataset.rec)];
          m.querySelector('#bTitle').value = r.title;
          if (r.icon) { selIcon = r.icon; iconBtn.textContent = selIcon; }
          if (r.color) { selColor = r.color; m.querySelectorAll('[data-col]').forEach((x) => x.classList.toggle('active', x.dataset.col === selColor)); }
          selDur = Number(r.duration) || 1;
          m.querySelectorAll('[data-dur]').forEach((x) => x.classList.toggle('active', Number(x.dataset.dur) === selDur));
        };
      });

      m.querySelectorAll('[data-dur]').forEach((b) => {
        b.onclick = () => { selDur = Number(b.dataset.dur); m.querySelectorAll('[data-dur]').forEach((x) => x.classList.toggle('active', x === b)); };
      });
      m.querySelectorAll('[data-col]').forEach((b) => {
        b.onclick = () => { selColor = b.dataset.col; m.querySelectorAll('[data-col]').forEach((x) => x.classList.toggle('active', x === b)); };
      });
      m.querySelectorAll('[data-rep]').forEach((b) => {
        b.onclick = () => { selRepeat = b.dataset.rep; m.querySelectorAll('[data-rep]').forEach((x) => x.classList.toggle('active', x === b)); };
      });
      m.querySelectorAll('[data-al]').forEach((b) => {
        b.onclick = () => {
          const id = b.dataset.al;
          selAlerts = selAlerts.includes(id) ? selAlerts.filter((x) => x !== id) : [...selAlerts, id];
          const on = selAlerts.includes(id);
          b.classList.toggle('active', on);
          b.lastElementChild.textContent = on ? 'ON' : 'OFF';
        };
      });

      m.querySelector('#bForm').onsubmit = (e) => {
        e.preventDefault();
        const start = timeInputToHrFloat(m.querySelector('#bTime').value);
        const targetDate = m.querySelector('#bDate').value || selectedDate;
        const prot = m.querySelector('#bProt').checked;
        if (!isEdit) {
          const conflict = hasProtectedOverlap(targetDate, start, selDur);
          if (conflict) { showToast(`Blocked: overlaps protected "${conflict.title}"`); return; }
        }
        const cleanSubs = subtasks.filter((st) => st.text.trim());
        const obj = {
          id: existing ? existing.id : uid(),
          date: targetDate,
          title: m.querySelector('#bTitle').value.trim(),
          start, duration: selDur,
          icon: selIcon, color: selColor,
          repeat: selRepeat,
          recurringWeekly: selRepeat === 'weekly' || prot,
          weekday: fromKey(targetDate).getDay(),
          alerts: selAlerts,
          subtasks: cleanSubs,
          notes: m.querySelector('#bNotes').value.trim(),
          protected: prot,
          done: existing ? existing.done : false,
        };
        if (isEdit) {
          const idx = state.blocks.findIndex((x) => x.id === existing.id);
          if (idx !== -1) state.blocks[idx] = obj;
        } else {
          state.blocks.push(obj);
        }
        selectedDate = targetDate;
        scheduleBlockAlerts(obj);
        saveState(); closeModal(); planView = 'month'; activeTab = 'plan'; render();
        showToast(isEdit ? 'Task updated' : 'Task scheduled');
      };
    });
  }

  function openLearningModal(defaultMin) {
    openModal(`<div class="section-head"><h3>Log Learning Session</h3><button type="button" id="closeM" class="icon-btn" aria-label="Close">×</button></div>
      <form id="lForm" class="stack-sm">
        <div><label class="field-label">Minutes</label><input id="lMin" type="number" min="1" class="input-base" value="${defaultMin || 25}" required/></div>
        <div><label class="field-label">Short takeaway</label><input id="lNote" class="input-base" required placeholder="What did you learn?"/></div>
        <div><label class="field-label">Link to a minutes-based goal (optional)</label><select id="lGoal" class="input-base"><option value="">None</option>${state.goals.filter((g) => !g.archived && /min/i.test(g.unit || '')).map((g) => `<option value="${g.id}">${esc(g.title)}</option>`).join('')}</select></div>
        <div class="modal-footer"><span></span><button type="submit" class="btn-primary">Save session</button></div>
      </form>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelector('#lForm').onsubmit = (e) => {
        e.preventDefault();
        const mins = Number(m.querySelector('#lMin').value) || 0;
        const gid = m.querySelector('#lGoal').value;
        state.learningLog.push({ id: uid(), date: TODAY, minutes: mins, takeaway: m.querySelector('#lNote').value.trim(), goalId: gid });
        if (gid) { const g = state.goals.find((x) => x.id === gid); if (g) g.current = Math.min(g.target, g.current + mins); }
        saveState(); closeModal(); render(); showToast('Learning logged');
      };
    });
  }

  function openTimerEditModal() {
    const t = state.timer;
    openModal(`<div class="section-head"><h3>Edit Focus Timer</h3><button type="button" id="closeM" class="icon-btn" aria-label="Close">×</button></div>
      <form id="tmForm" class="stack-sm">
        <div class="form-row-2">
          <div><label class="field-label" for="tmFocus">Focus (minutes)</label><input id="tmFocus" type="number" min="1" max="180" class="input-base" value="${Number(t.focusMinutes) || 25}" required/></div>
          <div><label class="field-label" for="tmBreak">Break (minutes)</label><input id="tmBreak" type="number" min="1" max="60" class="input-base" value="${Number(t.breakMinutes) || 5}" required/></div>
        </div>
        <button type="submit" class="btn-primary">Save timer</button>
      </form>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelector('#tmForm').onsubmit = (e) => {
        e.preventDefault();
        const fm = Math.max(1, Math.min(180, Number(m.querySelector('#tmFocus').value) || 25));
        const bm = Math.max(1, Math.min(60, Number(m.querySelector('#tmBreak').value) || 5));
        t.focusMinutes = fm; t.breakMinutes = bm;
        const activeMins = t.mode === 'focus' ? fm : bm;
        t.durationSec = activeMins * 60; t.remainingSec = t.durationSec;
        t.running = false; t.endAt = null;
        saveState(); ensureTimerLoop(); closeModal(); render();
        showToast(`Focus ${fm}m · Break ${bm}m saved`);
      };
    });
  }

  function openFocusCompleteModal(mins) {
    openModal(`<div class="section-head"><h3>Focus Complete</h3><button type="button" id="closeM" class="icon-btn" aria-label="Close">×</button></div>
      <p class="body-text">Great job completing ${mins} minutes. Log this to a learning session or goal?</p>
      <div class="modal-footer"><button type="button" id="skipF" class="btn-soft">Done</button><button type="button" id="logF" class="btn-primary">Log ${mins} min</button></div>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelector('#skipF').onclick = closeModal;
      m.querySelector('#logF').onclick = () => openLearningModal(mins);
    });
  }

  function openSleepModal() {
    const s = state.sleep[TODAY] || { bedtime: '', wakeTime: '' };
    openModal(`<div class="section-head"><h3>Log Sleep</h3><button type="button" id="closeM" class="icon-btn" aria-label="Close">×</button></div>
      <form id="slForm" class="stack-sm">
        <div class="form-row-2">
          <div><label class="field-label">Bedtime</label><input id="slBed" type="time" class="input-base" value="${esc(s.bedtime || '')}"/></div>
          <div><label class="field-label">Wake time</label><input id="slWake" type="time" class="input-base" value="${esc(s.wakeTime || '')}"/></div>
        </div>
        <button type="submit" class="btn-primary">Save</button>
      </form>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelector('#slForm').onsubmit = (e) => {
        e.preventDefault();
        state.sleep[TODAY] = { bedtime: m.querySelector('#slBed').value, wakeTime: m.querySelector('#slWake').value };
        saveState(); closeModal(); render(); showToast('Sleep saved');
      };
    });
  }

  function openWorkshopDateModal() {
    openModal(`<div class="section-head"><h3>Workshop Opening</h3><button type="button" id="closeM" class="icon-btn" aria-label="Close">×</button></div>
      <form id="wsForm" class="stack-sm">
        <div><label class="field-label">Title</label><input id="wsT" class="input-base" value="${esc(state.workshop.title)}" required/></div>
        <div><label class="field-label">Opening date</label><input id="wsD" type="date" class="input-base" value="${esc(state.workshop.openingDate)}" required/></div>
        <button type="submit" class="btn-primary">Save</button>
      </form>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelector('#wsForm').onsubmit = (e) => {
        e.preventDefault();
        state.workshop.title = m.querySelector('#wsT').value.trim();
        state.workshop.openingDate = m.querySelector('#wsD').value;
        saveState(); closeModal(); render(); showToast('Workshop updated');
      };
    });
  }

  function openWorkshopTaskModal(phaseId) {
    openModal(`<div class="section-head"><h3>Add Workshop Task</h3><button type="button" id="closeM" class="icon-btn" aria-label="Close">×</button></div>
      <form id="wtForm" class="stack-sm">
        <div><label class="field-label">Task</label><input id="wtText" class="input-base" required placeholder="e.g. Order workbench legs"/></div>
        <div><label class="field-label">Due date</label><input id="wtDate" type="date" class="input-base" value="${TODAY}" required/></div>
        <button type="submit" class="btn-primary">Add task</button>
      </form>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelector('#wtForm').onsubmit = (e) => {
        e.preventDefault();
        const due = m.querySelector('#wtDate').value || TODAY;
        state.tasks.push({ id: uid(), date: due, dueDate: due, text: m.querySelector('#wtText').value.trim(), slot: 'afternoon', phaseId, done: false });
        saveState(); closeModal(); render(); showToast('Workshop task scheduled');
      };
    });
  }

  function openFamilyMomentModal() {
    openModal(`<div class="section-head"><h3>Family Moment</h3><button type="button" id="closeM" class="icon-btn" aria-label="Close">×</button></div>
      <form id="fmForm" class="stack-sm">
        <div><label class="field-label">Date</label><input id="fmDate" type="date" class="input-base" value="${TODAY}"/></div>
        <div><label class="field-label">Memory note</label><textarea id="fmNote" rows="3" class="input-base" required placeholder="What made today special?"></textarea></div>
        <div><label class="field-label">Photo name (text only, optional)</label><input id="fmPhoto" class="input-base" placeholder="e.g. sunday_dinner.jpg"/></div>
        <button type="submit" class="btn-primary">Save moment</button>
      </form>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelector('#fmForm').onsubmit = (e) => {
        e.preventDefault();
        state.familyMoments.push({ id: uid(), date: m.querySelector('#fmDate').value || TODAY, note: m.querySelector('#fmNote').value.trim(), photoName: m.querySelector('#fmPhoto').value.trim() });
        saveState(); closeModal(); render(); showToast('Moment saved');
      };
    });
  }

  function openYearEndFamilyModal() {
    openModal(`<div class="section-head"><h3>Family Year-End Review</h3><button type="button" id="closeM" class="icon-btn" aria-label="Close">×</button></div>
      ${state.familyMoments.length ? `<div class="stack-sm">${state.familyMoments.map((fm) => `<div class="goal-card"><strong>${fmtDateNice(fm.date)} ${fromKey(fm.date).getFullYear()}</strong><p class="body-text">${esc(fm.note)}</p>${fm.photoName ? `<p class="muted">Photo: ${esc(fm.photoName)}</p>` : ''}</div>`).join('')}</div>` : '<p class="muted">No moments logged yet this year.</p>'}`, (m) => { m.querySelector('#closeM').onclick = closeModal; });
  }

  function openReviewModal(type) {
    openModal(`<div class="section-head"><h3>${type === 'monthly' ? 'Monthly' : 'Weekly'} Review</h3><button type="button" id="closeM" class="icon-btn" aria-label="Close">×</button></div>
      <form id="rvForm" class="stack-sm">
        <div><label class="field-label">Wins</label><textarea id="rvW" rows="2" class="input-base" placeholder="What went well?"></textarea></div>
        <div><label class="field-label">What drained you?</label><textarea id="rvD" rows="2" class="input-base" placeholder="Energy drains"></textarea></div>
        <div><label class="field-label">What restored you?</label><textarea id="rvR" rows="2" class="input-base" placeholder="What recharged you"></textarea></div>
        <div><label class="field-label">Top 3 priorities next week</label><textarea id="rvP" rows="2" class="input-base" placeholder="1. ... 2. ... 3. ..."></textarea></div>
        <button type="submit" class="btn-primary">Save review</button>
      </form>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelector('#rvForm').onsubmit = (e) => {
        e.preventDefault();
        state.reviews.push({ id: uid(), type, date: TODAY, wins: m.querySelector('#rvW').value.trim(), drained: m.querySelector('#rvD').value.trim(), restored: m.querySelector('#rvR').value.trim(), priorities: m.querySelector('#rvP').value.trim() });
        saveState(); closeModal(); render(); showToast('Review saved');
      };
    });
  }

  function openNameModal() {
    openModal(`<div class="section-head"><h3>Edit Name</h3><button type="button" id="closeM" class="icon-btn" aria-label="Close">×</button></div>
      <form id="nForm" class="stack-sm">
        <div><label class="field-label">Name</label><input id="nInp" class="input-base" required value="${esc(state.userName)}"/></div>
        <button type="submit" class="btn-primary">Save</button>
      </form>`, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelector('#nForm').onsubmit = (e) => { e.preventDefault(); state.userName = m.querySelector('#nInp').value.trim() || 'Friend'; saveState(); closeModal(); render(); };
    });
  }

  /* ── Android Back Press Handler ── */
  window.DayflowBack = function () {
    if (welcomeEl && !welcomeEl.classList.contains('hidden')) {
      if (obStep > 0) { obStep--; renderOnboarding(); return true; }
      return false;
    }
    if (modalBackdrop && !modalBackdrop.classList.contains('hidden')) {
      closeModal();
      return true;
    }
    if (activeTab !== 'home') {
      const prev = tabHistory.pop() || 'home';
      activeTab = prev;
      render();
      return true;
    }
    return false;
  };

  /* ── Navigation Bindings ── */
  document.querySelectorAll('.tab-btn').forEach((b) => { b.onclick = () => setTab(b.dataset.tab); });
  document.getElementById('railLogoBtn').onclick = () => { activeTab = 'home'; render(); };
  document.getElementById('topLogoBtn').onclick = () => { activeTab = 'home'; render(); };
  document.getElementById('railAddBtn').onclick = openQuickAdd;
  document.getElementById('fabBtn').onclick = openQuickAdd;

  try { if (!localStorage.getItem(WELCOME_KEY)) showWelcome(); } catch (e) { showWelcome(); }
  render();
})();
