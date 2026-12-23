(function () {
  const STORAGE_KEY = 'dayflow_softhour_v1';
  const THEME_KEY = 'dayflow_theme';

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  // Pastel themes matching the reel's gentle watercolor habit cards
  const PASTELS = [
    { bg: '#e8f3fb', border: '#cde2f3', wave: 'rgba(130, 189, 232, 0.34)', petal: '#6faad9' }, // sky
    { bg: '#f2ecfa', border: '#dfd2f0', wave: 'rgba(167, 139, 214, 0.30)', petal: '#9a7ec7' }, // lavender
    { bg: '#e9f5ee', border: '#cde7d8', wave: 'rgba(116, 186, 146, 0.32)', petal: '#5fa87f' }, // sage
    { bg: '#f9efe3', border: '#ebd8c2', wave: 'rgba(227, 178, 125, 0.32)', petal: '#d1995e' }, // sand
    { bg: '#fae9ee', border: '#eccfd8', wave: 'rgba(218, 138, 163, 0.32)', petal: '#c46c88' }, // blush
    { bg: '#faf4dd', border: '#ece1b7', wave: 'rgba(229, 202, 108, 0.32)', petal: '#cbb04c' }, // butter
  ];

  const BLOCK_COLORS = {
    focus:    { label: 'Focus',    bg: '#e9f5ee', border: '#cde7d8', dot: '#5fa87f' },
    meeting:  { label: 'Meeting',  bg: '#f2ecfa', border: '#dfd2f0', dot: '#9a7ec7' },
    wellness: { label: 'Wellness', bg: '#e8f3fb', border: '#cde2f3', dot: '#6faad9' },
    personal: { label: 'Personal', bg: '#fae9ee', border: '#eccfd8', dot: '#c46c88' },
    break:    { label: 'Break',    bg: '#f9efe3', border: '#ebd8c2', dot: '#d1995e' },
  };

  const HOURS = Array.from({ length: 18 }, (_, i) => i + 6);

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.getElementById('themeColorMeta');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#181316' : '#faf6f4');
    document.querySelectorAll('.theme-icon-svg').forEach((svg) => {
      svg.innerHTML = theme === 'dark'
        ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'
        : '<path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>';
    });
  }
  const savedTheme = localStorage.getItem(THEME_KEY) || 'light'; // Warm light default matching the reel
  applyTheme(savedTheme);

  function toKey(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  function fromKey(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
  function addDays(k, n) { const dt = fromKey(k); dt.setDate(dt.getDate() + n); return toKey(dt); }
  function getMonday(k) { const dt = fromKey(k); const day = dt.getDay(); dt.setDate(dt.getDate() + (day === 0 ? -6 : 1 - day)); return toKey(dt); }
  function fmtDateNice(k) { return fromKey(k).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }); }
  function fmtHour(h) { return `${h % 12 || 12}:00 ${h >= 12 ? 'PM' : 'AM'}`; }
  function fmtRange(s, dur) {
    const f = (v) => { const hh = Math.floor(v), mm = Math.round((v - hh) * 60); return `${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${hh >= 12 && hh < 24 ? 'PM' : 'AM'}`; };
    return `${f(s)} – ${f(s + dur)}`;
  }
  function uid() { return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4); }
  function esc(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }

  const TODAY = toKey(new Date());

  function seed() {
    const logs = {};
    const makeLog = (rate) => {
      const o = {};
      for (let i = 1; i <= 90; i++) {
        if (Math.sin(i * 1.7 + rate * 10) * 0.5 + 0.5 < rate) o[addDays(TODAY, -i)] = true;
      }
      return o;
    };
    const h1 = makeLog(0.86); h1[TODAY] = true;
    const h2 = makeLog(0.65); h2[TODAY] = true;
    const h3 = makeLog(0.75);
    const h4 = makeLog(0.72); h4[TODAY] = true;
    const h5 = makeLog(0.58);
    const h6 = makeLog(0.68); h6[TODAY] = true;

    return {
      userName: 'Mihir',
      xp: 66,
      countdown: { title: 'Goa getaway', date: addDays(TODAY, 47) },
      habits: [
        { id: 'h1', name: 'Drink water',   sub: '8 glasses',  pastel: 0, log: h1 },
        { id: 'h2', name: 'Morning walk',  sub: '30 minutes', pastel: 2, log: h2 },
        { id: 'h3', name: 'Sleep early',   sub: 'By 11 PM',   pastel: 1, log: h3 },
        { id: 'h4', name: 'Read 20 pages', sub: 'Calm focus', pastel: 3, log: h4 },
        { id: 'h5', name: 'Call family',   sub: 'Check in',   pastel: 4, log: h5 },
        { id: 'h6', name: 'Journal',       sub: '3 lines',    pastel: 5, log: h6 },
      ],
      goals: [
        { id: 'g1', title: 'Meditate 100 times',      current: 42, target: 100, unit: 'sessions', color: '#5fa87f' },
        { id: 'g2', title: 'Launch my personal app',  current: 4,  target: 5,   unit: 'milestones', color: '#c46c88' },
        { id: 'g3', title: 'Run 150 km this season',  current: 68, target: 150, unit: 'km', color: '#6faad9' },
      ],
      tasks: [
        { id: uid(), date: TODAY, text: 'Plan top priorities for the week', done: true },
        { id: uid(), date: TODAY, text: 'Review Dayflow Android layout',    done: true },
        { id: uid(), date: TODAY, text: 'Evening stretch & hydration',      done: false },
        { id: uid(), date: TODAY, text: 'Quiet reading before bed',         done: false },
      ],
      blocks: [
        { id: uid(), date: TODAY, title: 'Coffee & morning pages', start: 7.5, duration: 0.5, cat: 'break',    done: true },
        { id: uid(), date: TODAY, title: 'Deep work session',      start: 9.5, duration: 2,   cat: 'focus',    done: true },
        { id: uid(), date: TODAY, title: 'Lunch & slow walk',      start: 13,  duration: 1,   cat: 'wellness', done: false },
        { id: uid(), date: TODAY, title: 'Creative planning',      start: 16,  duration: 1,   cat: 'personal', done: false },
      ],
      notes: { [TODAY]: 'Coffee on Sunday, calm on Monday. Keep today gentle and focused.' },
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

  // Focus timer
  let timerMode = 'focus', timerSec = 25 * 60, timerId = null;
  function fmtTimer(s) { return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg; el.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('hidden'), 2000);
  }

  function popXP(clientX, clientY, label = '+10 XP') {
    const el = document.createElement('div');
    el.className = 'xp-pop';
    el.textContent = label;
    el.style.left = `${clientX}px`;
    el.style.top = `${clientY}px`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }

  function computeStreak(h) {
    let s = 0, c = h.log[TODAY] ? TODAY : addDays(TODAY, -1);
    while (h.log[c]) { s++; c = addDays(c, -1); }
    return s;
  }

  function overallStreak() {
    let s = 0;
    let c = state.habits.some((h) => h.log[TODAY]) ? TODAY : addDays(TODAY, -1);
    while (state.habits.some((h) => h.log[c])) { s++; c = addDays(c, -1); }
    return s;
  }

  function greeting() {
    const hr = new Date().getHours();
    return hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  }

  function ringSvg(pct, size = 38, color = 'var(--accent)') {
    const r = (size - 6) / 2, circ = 2 * Math.PI * r, off = circ * (1 - Math.min(1, pct / 100));
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg);flex-shrink:0;"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--border)" stroke-width="3.5"/><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${off}"/></svg>`;
  }

  function flowerSvg(color) {
    return `<svg class="habit-flower" viewBox="0 0 40 40" fill="none">
      <path d="M20 38V20" stroke="#5f8f6f" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M20 30c-5-.5-8-3.5-8-7.5 4 .5 8 3 8 7.5z" fill="#7ab38b"/>
      <circle cx="20" cy="11" r="5" fill="${color}" opacity="0.88"/>
      <circle cx="13" cy="16" r="5" fill="${color}" opacity="0.82"/>
      <circle cx="27" cy="16" r="5" fill="${color}" opacity="0.82"/>
      <circle cx="15.5" cy="23" r="4.8" fill="${color}" opacity="0.82"/>
      <circle cx="24.5" cy="23" r="4.8" fill="${color}" opacity="0.82"/>
      <circle cx="20" cy="17" r="4.2" fill="#fde68a"/>
    </svg>`;
  }

  function heroArtSvg(doneCount, totalCount) {
    const flowers = Array.from({ length: Math.min(doneCount, 8) }, (_, i) => {
      const xs = [26, 72, 128, 186, 250, 318, 378, 430];
      const colors = ['#f4a7b9', '#fde68a', '#b8e0d2', '#f7c59f', '#cbb2e8', '#f4a7b9', '#fde68a', '#a5d8ff'];
      const x = xs[i], y = 132 + (i % 2) * 8;
      return `<g transform="translate(${x},${y})"><line x1="0" y1="0" x2="0" y2="26" stroke="#5c8e6c" stroke-width="2"/><circle cx="0" cy="-2" r="5.5" fill="${colors[i]}"/><circle cx="0" cy="-2" r="2" fill="#fff"/></g>`;
    }).join('');
    return `<svg class="hero-art" viewBox="0 0 500 180" preserveAspectRatio="xMidYMax slice">
      <circle cx="430" cy="48" r="26" fill="#fde68a" opacity="0.85"/>
      <path d="M0 128 Q110 92 230 124 T500 112 L500 180 L0 180 Z" fill="#cde5c7" opacity="0.72"/>
      <path d="M0 146 Q150 118 300 146 T500 132 L500 180 L0 180 Z" fill="#b4d6ad" opacity="0.88"/>
      ${flowers}
    </svg>`;
  }

  function daysUntil(dateKey) {
    const a = fromKey(TODAY), b = fromKey(dateKey);
    return Math.max(0, Math.round((b - a) / 86400000));
  }

  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalCard = document.getElementById('modalCard');
  function openModal(html, onMount) {
    modalCard.innerHTML = `<div class="sheet-handle"></div>${html}`;
    modalBackdrop.classList.remove('hidden');
    if (onMount) onMount(modalCard);
  }
  function closeModal() { modalBackdrop.classList.add('hidden'); modalCard.innerHTML = ''; }
  modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modalBackdrop.classList.contains('hidden')) closeModal(); });

  function updateNav() {
    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.setAttribute('aria-selected', b.dataset.tab === activeTab ? 'true' : 'false');
    });
  }

  function render() {
    updateNav();
    const main = document.getElementById('mainContent');
    if (activeTab === 'home') renderHome(main);
    else if (activeTab === 'plan') renderDayPlan(main);
    else if (activeTab === 'calendar') renderCalendar(main);
    else renderGoalsSettings(main);
  }

  // 1. HOME (Softhour-inspired calm botanical dashboard)
  function renderHome(c) {
    const doneHabits = state.habits.filter((h) => h.log[TODAY]).length;
    const totalHabits = state.habits.length;
    const cdDays = String(daysUntil(state.countdown.date)).padStart(2, '0');
    const weeksCols = window.innerWidth >= 700 ? 28 : 16;
    const hmDays = weeksCols * 7;

    c.innerHTML = `
      <!-- Scenic Illustrated Hero Banner -->
      <section class="hero-banner">
        ${heroArtSvg(doneHabits, totalHabits)}
        <div class="hero-top">
          <div>
            <h1 class="hero-greeting" id="editNameBtn" title="Tap to edit name">${greeting()}, ${esc(state.userName)}</h1>
            <p class="hero-sub">${fmtDateNice(TODAY)} · ${doneHabits} of ${totalHabits} in bloom</p>
          </div>
          <div class="hero-pills">
            <span class="frosted-pill" title="Current streak">🔥 ${overallStreak()}</span>
            <span class="frosted-pill" title="Total XP">🌿 ${state.xp}</span>
          </div>
        </div>
        <div class="hero-actions-mobile">
          <span class="hero-quote">Coffee on Sunday, calm on Monday.</span>
          <button type="button" id="themeToggleHero" class="hero-theme-btn" aria-label="Toggle theme">
            <svg class="theme-icon-svg" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"></svg>
          </button>
        </div>
      </section>

      <!-- Habits Grid Card -->
      <section class="soft-card card-pad">
        <div class="section-head">
          <div>
            <h2>Habits</h2>
            <p class="muted">${doneHabits} of ${totalHabits} done today</p>
          </div>
          <div class="habits-header-right">
            <div class="dot-chain" aria-hidden="true">
              ${state.habits.map((h) => `<span class="chain-dot ${h.log[TODAY] ? 'done' : ''}"></span>`).join('')}
            </div>
            <button type="button" id="addHabitQuick" class="circle-icon-btn" aria-label="Add habit">
              <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
            </button>
          </div>
        </div>

        <div class="habits-grid">
          ${state.habits.map((h) => {
            const p = PASTELS[h.pastel % PASTELS.length];
            const done = !!h.log[TODAY];
            const st = computeStreak(h);
            return `
              <button type="button" class="habit-tile ${done ? 'done' : ''}" data-habit-id="${h.id}"
                style="--tile-bg:${p.bg};--tile-border:${p.border};--tile-wave:${p.wave};">
                <div class="habit-wave" style="height:${done ? '68%' : '18%'};">
                  <svg viewBox="0 0 200 16" preserveAspectRatio="none"><path d="M0 10 Q50 0 100 10 T200 10 L200 16 L0 16 Z" fill="${p.wave}"/></svg>
                </div>
                ${flowerSvg(p.petal)}
                <div class="habit-tile-top">
                  <span class="habit-status-circle">
                    ${done ? '<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.8" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg>' : '<svg width="11" height="11" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>'}
                  </span>
                  <span class="habit-streak-chip">${st > 0 ? `🔥 ${st}d` : ''}</span>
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

      <!-- Consistency Heatmap -->
      <section class="soft-card card-pad">
        <div class="section-head">
          <h2>Consistency, last ${weeksCols} weeks</h2>
        </div>
        <div class="heatmap-scroll">
          <div class="heatmap-matrix">
            ${Array.from({ length: hmDays }, (_, i) => {
              const d = addDays(TODAY, i - (hmDays - 1));
              const cnt = state.habits.filter((h) => h.log[d]).length;
              const r = totalHabits ? cnt / totalHabits : 0;
              const lvl = r === 0 ? 0 : r < 0.34 ? 1 : r < 0.67 ? 2 : r < 1 ? 3 : 4;
              return `<span class="hm-sq lvl-${lvl}" title="${d}: ${cnt}/${totalHabits}"></span>`;
            }).join('')}
          </div>
        </div>
      </section>

      <!-- Goals Card -->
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
                  <div style="min-width:0">
                    <p class="goal-title">${esc(g.title)}</p>
                    <p class="goal-sub">${g.current} / ${g.target} ${esc(g.unit)} · ${pct}%</p>
                  </div>
                </div>
                <button type="button" class="goal-plus" data-goal-inc="${g.id}">+1</button>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- Countdown Flip-Clock Card -->
      <section class="countdown-card" id="editCountdownBtn" role="button" tabindex="0" title="Tap to edit countdown">
        <div>
          <p class="countdown-title">${esc(state.countdown.title)}</p>
          <p class="countdown-date">${fmtDateNice(state.countdown.date)} ${fromKey(state.countdown.date).getFullYear()}</p>
        </div>
        <div class="flip-row">
          ${cdDays.split('').map((d) => `<span class="flip-tile">${d}</span>`).join('')}
          <span class="flip-unit">days</span>
        </div>
      </section>

      <!-- Vision Board Polaroids -->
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

    applyTheme(document.documentElement.getAttribute('data-theme') || 'light');
    c.querySelector('#themeToggleHero').onclick = toggleTheme;
    c.querySelector('#editNameBtn').onclick = () => openNameModal();
    c.querySelector('#addHabitQuick').onclick = () => openHabitModal();
    c.querySelector('#seeGoalsBtn').onclick = () => { activeTab = 'goals'; render(); };
    c.querySelector('#editCountdownBtn').onclick = () => openCountdownModal();

    c.querySelectorAll('[data-habit-id]').forEach((btn) => {
      btn.onclick = (e) => {
        const h = state.habits.find((x) => x.id === btn.dataset.habitId);
        if (!h) return;
        const was = !!h.log[TODAY];
        h.log[TODAY] = !was;
        if (!was) {
          state.xp += 10;
          popXP(e.clientX || window.innerWidth / 2, e.clientY || 260, '+10 XP');
        } else {
          state.xp = Math.max(0, state.xp - 10);
        }
        saveState();
        render();
      };
    });

    c.querySelectorAll('[data-goal-inc]').forEach((btn) => {
      btn.onclick = (e) => {
        const g = state.goals.find((x) => x.id === btn.dataset.goalInc);
        if (!g) return;
        g.current = Math.min(g.target, g.current + 1);
        state.xp += 5;
        popXP(e.clientX, e.clientY, '+5 XP');
        saveState();
        render();
      };
    });
  }

  // 2. DAY PLAN & TIME BLOCK SCHEDULE
  function renderDayPlan(c) {
    const week = Array.from({ length: 7 }, (_, i) => addDays(getMonday(selectedDate), i));
    const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const tasks = state.tasks.filter((t) => t.date === selectedDate);
    const blocks = state.blocks.filter((b) => b.date === selectedDate).sort((a, b) => a.start - b.start);

    c.innerHTML = `
      <section class="soft-card card-pad">
        <div class="section-head">
          <h2>Day Plan</h2>
          <span class="muted">${fmtDateNice(selectedDate)}</span>
        </div>
        <div class="week-strip">
          ${week.map((d, i) => `
            <button type="button" class="week-day-pill ${d === selectedDate ? 'selected' : ''}" data-day-pick="${d}">
              <span class="wd-name">${names[i]}</span>
              <span class="wd-num">${fromKey(d).getDate()}</span>
            </button>
          `).join('')}
        </div>
      </section>

      <div class="plan-grid">
        <div class="stack">
          <!-- Calm Focus Timer -->
          <section class="soft-card card-pad">
            <div class="pomo-row">
              <div>
                <p class="muted" style="margin-bottom:2px;">${timerMode === 'focus' ? 'Calm focus session' : 'Gentle break'}</p>
                <div id="pomoVal" class="pomo-num">${fmtTimer(timerSec)}</div>
              </div>
              <div class="btn-group">
                <button id="pomoMode" class="btn-soft">${timerMode === 'focus' ? 'Break' : 'Focus'}</button>
                <button id="pomoToggle" class="btn-primary">${timerId ? 'Pause' : 'Start'}</button>
              </div>
            </div>
          </section>

          <!-- Tasks -->
          <section class="soft-card card-pad">
            <div class="section-head"><h3>Tasks</h3><span class="muted">${tasks.filter((t) => t.done).length}/${tasks.length} done</span></div>
            <form id="taskForm" class="task-form">
              <input id="taskInp" type="text" required placeholder="Write a gentle task..." class="input-base" />
              <button type="submit" class="btn-primary">Add</button>
            </form>
            <div class="stack-sm">
              ${tasks.length ? tasks.map((t) => `
                <div class="task-row">
                  <button type="button" data-t-tog="${t.id}" class="check-circle ${t.done ? 'done' : ''}" aria-label="Toggle task">
                    ${t.done ? '<svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg>' : ''}
                  </button>
                  <span class="task-text ${t.done ? 'done' : ''}">${esc(t.text)}</span>
                  <button type="button" data-t-del="${t.id}" class="icon-x" aria-label="Delete">×</button>
                </div>
              `).join('') : '<p class="muted">No tasks yet for this day.</p>'}
            </div>
          </section>

          <!-- Notes -->
          <section class="soft-card card-pad">
            <div class="section-head"><h3>Daily Note</h3><span id="noteHint" class="muted">Auto-saved</span></div>
            <textarea id="noteArea" rows="3" placeholder="Reflections, gratitude, or thoughts..." class="input-base">${esc(state.notes[selectedDate] || '')}</textarea>
          </section>
        </div>

        <!-- Hourly Schedule -->
        <section class="soft-card card-pad">
          <div class="section-head">
            <h3>Time Blocks</h3>
            <button id="addBlkBtn" class="btn-primary">+ Block</button>
          </div>
          <div>
            ${HOURS.map((hr) => {
              const here = blocks.filter((b) => Math.floor(b.start) === hr);
              return `
                <div class="time-slot" data-slot="${hr}">
                  <div class="time-label">${fmtHour(hr)}</div>
                  <div class="time-body">
                    ${here.map((b) => {
                      const col = BLOCK_COLORS[b.cat] || BLOCK_COLORS.focus;
                      return `
                        <div class="block-card" data-blk="${b.id}" style="background:${col.bg};border-color:${col.border};color:#2b2225;">
                          <div>
                            <div style="font-weight:600;${b.done ? 'text-decoration:line-through;opacity:0.6;' : ''}">${esc(b.title)}</div>
                            <div style="font-size:11.5px;opacity:0.7;">${fmtRange(b.start, b.duration)} · ${col.label}</div>
                          </div>
                          <button type="button" data-blk-del="${b.id}" class="icon-x" style="color:#5c4b51;">×</button>
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      </div>
    `;

    c.querySelectorAll('[data-day-pick]').forEach((b) => { b.onclick = () => { selectedDate = b.dataset.dayPick; render(); }; });
    c.querySelector('#pomoToggle').onclick = () => {
      if (timerId) { clearInterval(timerId); timerId = null; }
      else {
        timerId = setInterval(() => {
          if (timerSec > 0) { timerSec--; const el = document.getElementById('pomoVal'); if (el) el.textContent = fmtTimer(timerSec); }
          else { clearInterval(timerId); timerId = null; showToast('Session complete!'); render(); }
        }, 1000);
      }
      render();
    };
    c.querySelector('#pomoMode').onclick = () => {
      clearInterval(timerId); timerId = null;
      timerMode = timerMode === 'focus' ? 'break' : 'focus';
      timerSec = timerMode === 'focus' ? 25 * 60 : 5 * 60;
      render();
    };
    c.querySelector('#taskForm').onsubmit = (e) => {
      e.preventDefault();
      const text = c.querySelector('#taskInp').value.trim(); if (!text) return;
      state.tasks.push({ id: uid(), date: selectedDate, text, done: false });
      saveState(); render(); showToast('Task added');
    };
    c.querySelectorAll('[data-t-tog]').forEach((b) => {
      b.onclick = () => { const t = state.tasks.find((x) => x.id === b.dataset.tTog); if (t) { t.done = !t.done; saveState(); render(); } };
    });
    c.querySelectorAll('[data-t-del]').forEach((b) => {
      b.onclick = () => { state.tasks = state.tasks.filter((x) => x.id !== b.dataset.tDel); saveState(); render(); };
    });
    c.querySelector('#noteArea').oninput = (e) => { state.notes[selectedDate] = e.target.value; saveState(); c.querySelector('#noteHint').textContent = 'Saved'; };
    c.querySelector('#addBlkBtn').onclick = () => openBlockModal(9);
    c.querySelectorAll('[data-slot]').forEach((s) => {
      s.onclick = (e) => { if (!e.target.closest('[data-blk]')) openBlockModal(Number(s.dataset.slot)); };
    });
    c.querySelectorAll('[data-blk-del]').forEach((b) => {
      b.onclick = (e) => { e.stopPropagation(); state.blocks = state.blocks.filter((x) => x.id !== b.dataset.blkDel); saveState(); render(); };
    });
  }

  // 3. CALENDAR VIEW
  function renderCalendar(c) {
    const y = calendarMonth.getFullYear(), m = calendarMonth.getMonth(), first = new Date(y, m, 1);
    const off = (first.getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate();
    const cells = [...Array(off).fill(null), ...Array.from({ length: dim }, (_, i) => toKey(new Date(y, m, i + 1)))];
    const selTasks = state.tasks.filter((t) => t.date === selectedDate);
    const selBlocks = state.blocks.filter((b) => b.date === selectedDate);

    c.innerHTML = `
      <section class="soft-card card-pad">
        <div class="section-head">
          <h2>${first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
          <div class="btn-group">
            <button id="prevMo" class="btn-soft">Prev</button>
            <button id="nextMo" class="btn-soft">Next</button>
          </div>
        </div>
        <div class="cal-weekdays">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d) => `<div>${d}</div>`).join('')}</div>
        <div class="cal-days">
          ${cells.map((k) => {
            if (!k) return '<div></div>';
            const hasH = state.habits.some((h) => h.log[k]);
            const hasT = state.tasks.some((t) => t.date === k);
            const hasB = state.blocks.some((b) => b.date === k);
            return `<button type="button" class="cal-day ${k === selectedDate ? 'selected' : ''}" data-cday="${k}" style="${k === TODAY && k !== selectedDate ? 'border-color:var(--accent);' : ''}">
              <span style="font-size:12.5px;font-weight:${k === TODAY ? '700' : '500'};">${fromKey(k).getDate()}</span>
              <span class="dot-row">
                ${hasH ? '<span class="mini-dot" style="background:var(--accent);"></span>' : ''}
                ${hasT ? '<span class="mini-dot" style="background:#5fa87f;"></span>' : ''}
                ${hasB ? '<span class="mini-dot" style="background:#6faad9;"></span>' : ''}
              </span>
            </button>`;
          }).join('')}
        </div>
      </section>

      <section class="soft-card card-pad">
        <div class="section-head">
          <h3>${fmtDateNice(selectedDate)}</h3>
          <button id="openDayBtn" class="btn-primary">Open Day Plan</button>
        </div>
        <p class="muted">${selTasks.length} tasks · ${selBlocks.length} time blocks · ${state.habits.filter((h) => h.log[selectedDate]).length}/${state.habits.length} habits in bloom</p>
      </section>
    `;
    c.querySelector('#prevMo').onclick = () => { calendarMonth = new Date(y, m - 1, 1); render(); };
    c.querySelector('#nextMo').onclick = () => { calendarMonth = new Date(y, m + 1, 1); render(); };
    c.querySelectorAll('[data-cday]').forEach((b) => { b.onclick = () => { selectedDate = b.dataset.cday; render(); }; });
    c.querySelector('#openDayBtn').onclick = () => { activeTab = 'plan'; render(); };
  }

  // 4. GOALS & BACKUP
  function renderGoalsSettings(c) {
    c.innerHTML = `
      <section class="soft-card card-pad">
        <div class="section-head">
          <h2>All Goals</h2>
          <button id="addGoalBtn" class="btn-primary">+ New Goal</button>
        </div>
        <div class="goal-list">
          ${state.goals.map((g) => {
            const pct = g.target ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
            return `
              <div class="goal-row">
                <div class="goal-left">
                  ${ringSvg(pct, 38, g.color)}
                  <div><p class="goal-title">${esc(g.title)}</p><p class="goal-sub">${g.current} / ${g.target} ${esc(g.unit)} · ${pct}%</p></div>
                </div>
                <div class="btn-group" style="align-items:center;">
                  <button type="button" class="goal-plus" data-g-inc="${g.id}">+1</button>
                  <button type="button" class="icon-x" data-g-del="${g.id}" aria-label="Delete">×</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <section class="soft-card card-pad">
        <h3>Backup & Preferences</h3>
        <p class="muted">Saved locally on your Android device with offline support.</p>
        <div class="btn-group" style="flex-wrap:wrap;">
          <button id="exportBtn" class="btn-soft">Export JSON</button>
          <label class="btn-soft" style="display:inline-flex;align-items:center;cursor:pointer;">Import JSON<input id="importInp" type="file" accept="application/json" class="hidden"/></label>
          <button id="resetBtn" class="btn-soft" style="color:#c4455d;">Reset Demo</button>
        </div>
      </section>
    `;
    c.querySelector('#addGoalBtn').onclick = () => openGoalModal();
    c.querySelectorAll('[data-g-inc]').forEach((b) => {
      b.onclick = () => { const g = state.goals.find((x) => x.id === b.dataset.gInc); if (g) { g.current = Math.min(g.target, g.current + 1); saveState(); render(); } };
    });
    c.querySelectorAll('[data-g-del]').forEach((b) => {
      b.onclick = () => { state.goals = state.goals.filter((x) => x.id !== b.dataset.gDel); saveState(); render(); };
    });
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
  function openQuickAdd() {
    openModal(`
      <div class="section-head"><h3>Quick Add</h3><button id="closeM" class="icon-x">✕</button></div>
      <div class="stack-sm">
        <button class="qa-item" id="qaH"><span class="qa-badge" style="background:#e9f5ee;">🌿</span><span>New Habit</span></button>
        <button class="qa-item" id="qaT"><span class="qa-badge" style="background:#e8f3fb;">✓</span><span>New Task for Today</span></button>
        <button class="qa-item" id="qaB"><span class="qa-badge" style="background:#f9efe3;">◷</span><span>Schedule Time Block</span></button>
        <button class="qa-item" id="qaG"><span class="qa-badge" style="background:#fae9ee;">◎</span><span>New Goal</span></button>
      </div>
    `, (m) => {
      m.querySelector('#closeM').onclick = closeModal;
      m.querySelector('#qaH').onclick = openHabitModal;
      m.querySelector('#qaT').onclick = () => { closeModal(); activeTab = 'plan'; render(); setTimeout(() => document.getElementById('taskInp')?.focus(), 50); };
      m.querySelector('#qaB').onclick = () => openBlockModal(9);
      m.querySelector('#qaG').onclick = openGoalModal;
    });
  }

  function openHabitModal() {
    openModal(`
      <div class="section-head"><h3>New Habit</h3><button id="closeM" class="icon-x">✕</button></div>
      <form id="hForm" class="stack-sm">
        <div><label class="field-label">Name</label><input id="hName" required placeholder="e.g. Meditate 10 min" class="input-base"/></div>
        <div><label class="field-label">Short subtitle</label><input id="hSub" placeholder="e.g. Quiet breath" class="input-base"/></div>
        <div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Create</button></div></div>
      </form>
    `, (m) => {
      m.querySelector('#hName').focus(); m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#hForm').onsubmit = (e) => {
        e.preventDefault();
        const name = m.querySelector('#hName').value.trim(); if (!name) return;
        state.habits.push({ id: uid(), name, sub: m.querySelector('#hSub').value.trim() || 'Daily', pastel: state.habits.length % PASTELS.length, log: {} });
        saveState(); closeModal(); activeTab = 'home'; render(); showToast('Habit planted');
      };
    });
  }

  function openBlockModal(defaultHour) {
    openModal(`
      <div class="section-head"><h3>Schedule Time Block</h3><button id="closeM" class="icon-x">✕</button></div>
      <form id="bForm" class="stack-sm">
        <div><label class="field-label">Title</label><input id="bTitle" required placeholder="e.g. Deep work" class="input-base"/></div>
        <div class="form-row-2">
          <div><label class="field-label">Start</label><select id="bStart" class="input-base">${HOURS.flatMap((h) => [h, h + 0.5]).map((t) => `<option value="${t}" ${t === defaultHour ? 'selected' : ''}>${Math.floor(t) % 12 || 12}:${t % 1 ? '30' : '00'} ${t >= 12 ? 'PM' : 'AM'}</option>`).join('')}</select></div>
          <div><label class="field-label">Duration</label><select id="bDur" class="input-base">${[0.5, 1, 1.5, 2, 3].map((d) => `<option value="${d}" ${d === 1 ? 'selected' : ''}>${d} hr</option>`).join('')}</select></div>
        </div>
        <div><label class="field-label">Color</label><select id="bCat" class="input-base">${Object.entries(BLOCK_COLORS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select></div>
        <div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Save</button></div></div>
      </form>
    `, (m) => {
      m.querySelector('#bTitle').focus(); m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#bForm').onsubmit = (e) => {
        e.preventDefault();
        state.blocks.push({ id: uid(), date: selectedDate, title: m.querySelector('#bTitle').value.trim(), start: Number(m.querySelector('#bStart').value), duration: Number(m.querySelector('#bDur').value), cat: m.querySelector('#bCat').value, done: false });
        saveState(); closeModal(); activeTab = 'plan'; render(); showToast('Block scheduled');
      };
    });
  }

  function openGoalModal() {
    openModal(`
      <div class="section-head"><h3>New Goal</h3><button id="closeM" class="icon-x">✕</button></div>
      <form id="gForm" class="stack-sm">
        <div><label class="field-label">Goal title</label><input id="gTitle" required placeholder="e.g. Read 12 books" class="input-base"/></div>
        <div class="form-row-2">
          <div><label class="field-label">Target</label><input id="gTarget" type="number" min="1" value="12" class="input-base"/></div>
          <div><label class="field-label">Unit</label><input id="gUnit" value="books" class="input-base"/></div>
        </div>
        <div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Add Goal</button></div></div>
      </form>
    `, (m) => {
      m.querySelector('#gTitle').focus(); m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#gForm').onsubmit = (e) => {
        e.preventDefault();
        const cols = ['#5fa87f', '#c46c88', '#6faad9', '#d1995e', '#9a7ec7'];
        state.goals.push({ id: uid(), title: m.querySelector('#gTitle').value.trim(), current: 0, target: Number(m.querySelector('#gTarget').value) || 10, unit: m.querySelector('#gUnit').value.trim() || 'steps', color: cols[state.goals.length % cols.length] });
        saveState(); closeModal(); render(); showToast('Goal added');
      };
    });
  }

  function openCountdownModal() {
    openModal(`
      <div class="section-head"><h3>Edit Countdown</h3><button id="closeM" class="icon-x">✕</button></div>
      <form id="cdForm" class="stack-sm">
        <div><label class="field-label">Event title</label><input id="cdTitle" required value="${esc(state.countdown.title)}" class="input-base"/></div>
        <div><label class="field-label">Date</label><input id="cdDate" type="date" required value="${state.countdown.date}" class="input-base"/></div>
        <div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Save</button></div></div>
      </form>
    `, (m) => {
      m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#cdForm').onsubmit = (e) => {
        e.preventDefault();
        state.countdown = { title: m.querySelector('#cdTitle').value.trim(), date: m.querySelector('#cdDate').value };
        saveState(); closeModal(); render(); showToast('Countdown updated');
      };
    });
  }

  function openNameModal() {
    openModal(`
      <div class="section-head"><h3>Your Name</h3><button id="closeM" class="icon-x">✕</button></div>
      <form id="nForm" class="stack-sm">
        <input id="nInp" required value="${esc(state.userName)}" class="input-base"/>
        <div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelM" class="btn-soft">Cancel</button><button type="submit" class="btn-primary">Save</button></div></div>
      </form>
    `, (m) => {
      m.querySelector('#nInp').focus(); m.querySelector('#closeM').onclick = closeModal; m.querySelector('#cancelM').onclick = closeModal;
      m.querySelector('#nForm').onsubmit = (e) => {
        e.preventDefault();
        state.userName = m.querySelector('#nInp').value.trim() || 'Friend';
        saveState(); closeModal(); render();
      };
    });
  }

  function toggleTheme() {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  }

  document.querySelectorAll('.tab-btn').forEach((b) => { b.onclick = () => { activeTab = b.dataset.tab; render(); }; });
  document.getElementById('railLogoBtn').onclick = () => { activeTab = 'home'; render(); };
  document.getElementById('railAddBtn').onclick = openQuickAdd;
  document.getElementById('fabBtn').onclick = openQuickAdd;
  document.getElementById('themeToggleRail').onclick = toggleTheme;

  render();
})();
