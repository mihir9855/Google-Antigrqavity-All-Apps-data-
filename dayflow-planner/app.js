(function () {
  const STORAGE_KEY = 'dayflow_planner_v1';
  const THEME_KEY = 'dayflow_theme';

  // Register offline service worker for Android PWA
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  const CATEGORIES = {
    focus:    { label: 'Focus',    color: 'var(--chart-1)' },
    meeting:  { label: 'Meeting',  color: 'var(--chart-2)' },
    wellness: { label: 'Wellness', color: 'var(--chart-3)' },
    personal: { label: 'Personal', color: 'var(--chart-4)' },
    break:    { label: 'Break',    color: 'var(--chart-5)' },
  };
  const HABIT_COLORS = ['var(--chart-1)', 'var(--chart-3)', 'var(--chart-2)', 'var(--chart-4)', 'var(--chart-5)'];
  const HOURS = Array.from({ length: 18 }, (_, i) => i + 6);

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.getElementById('themeColorMeta');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b0f16' : '#f4f6fa');
    const icon = document.getElementById('themeIcon');
    if (icon) {
      icon.innerHTML = theme === 'dark'
        ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>'
        : '<path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>';
    }
  }
  const savedTheme = localStorage.getItem(THEME_KEY) ||
    (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(savedTheme);

  function toKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }
  function fromKey(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  function addDays(key, delta) {
    const dt = fromKey(key); dt.setDate(dt.getDate() + delta); return toKey(dt);
  }
  function getMonday(key) {
    const dt = fromKey(key); const day = dt.getDay();
    dt.setDate(dt.getDate() + (day === 0 ? -6 : 1 - day)); return toKey(dt);
  }
  function fmtFullDate(key) {
    return fromKey(key).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  }
  function fmtShortDate(key) {
    return fromKey(key).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  function fmtHour(h) {
    return `${h % 12 === 0 ? 12 : h % 12}:00 ${h >= 12 ? 'PM' : 'AM'}`;
  }
  function fmtTimeRange(start, dur) {
    const fmt = (v) => {
      const hh = Math.floor(v), mm = Math.round((v - hh) * 60);
      return `${hh % 12 === 0 ? 12 : hh % 12}:${String(mm).padStart(2, '0')} ${hh >= 12 && hh < 24 ? 'PM' : 'AM'}`;
    };
    return `${fmt(start)} – ${fmt(start + dur)}`;
  }
  function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
  function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }

  const TODAY = toKey(new Date());

  function seedData() {
    const y = addDays(TODAY, -1), d2 = addDays(TODAY, -2), d3 = addDays(TODAY, -3), d4 = addDays(TODAY, -4), d5 = addDays(TODAY, -5), tm = addDays(TODAY, 1);
    return {
      priorities: { [TODAY]: ['Finish weekly sprint roadmap', '30-minute workout before evening', 'Review and reply to pending emails'] },
      tasks: [
        { id: uid(), date: TODAY, text: 'Draft project milestones & timeline', priority: 'high', done: true },
        { id: uid(), date: TODAY, text: 'Clear inbox and flag urgent threads', priority: 'medium', done: true },
        { id: uid(), date: TODAY, text: 'Prepare talking points for 2 PM sync', priority: 'high', done: false },
        { id: uid(), date: TODAY, text: 'Grocery run for meal prep', priority: 'low', done: false },
        { id: uid(), date: TODAY, text: 'Evening walk & stretch', priority: 'medium', done: false },
        { id: uid(), date: y, text: 'Organize weekly finances', priority: 'medium', done: true },
        { id: uid(), date: y, text: 'Refactor notes into action items', priority: 'high', done: true },
        { id: uid(), date: tm, text: 'Deep work on core feature', priority: 'high', done: false },
      ],
      blocks: [
        { id: uid(), date: TODAY, title: 'Morning Routine & Journaling', start: 7, duration: 1, category: 'wellness', done: true },
        { id: uid(), date: TODAY, title: 'Deep Work: Sprint Roadmap', start: 9, duration: 2, category: 'focus', done: true },
        { id: uid(), date: TODAY, title: 'Lunch & Recharge Walk', start: 12.5, duration: 1, category: 'break', done: false },
        { id: uid(), date: TODAY, title: 'Team Check-in Sync', start: 14, duration: 1, category: 'meeting', done: false },
        { id: uid(), date: TODAY, title: 'Strength Training / Run', start: 17.5, duration: 1, category: 'wellness', done: false },
        { id: uid(), date: TODAY, title: 'Read 20 pages', start: 21, duration: 0.5, category: 'personal', done: false },
        { id: uid(), date: y, title: 'Weekly Planning Session', start: 9, duration: 1.5, category: 'focus', done: true },
        { id: uid(), date: d2, title: 'Creative Study Block', start: 10, duration: 2, category: 'focus', done: true },
      ],
      habits: [
        { id: 'h1', name: 'Drink 2.5L Water', category: 'Health', target: 7, color: HABIT_COLORS[0], log: { [TODAY]:true, [y]:true, [d2]:true, [d3]:true, [d4]:true, [d5]:true } },
        { id: 'h2', name: 'Exercise 30 min', category: 'Fitness', target: 5, color: HABIT_COLORS[1], log: { [y]:true, [d2]:true, [d4]:true, [d5]:true } },
        { id: 'h3', name: 'Read 20 pages', category: 'Growth', target: 6, color: HABIT_COLORS[2], log: { [TODAY]:true, [y]:true, [d3]:true, [d4]:true } },
        { id: 'h4', name: 'Morning Planning', category: 'Focus', target: 7, color: HABIT_COLORS[3], log: { [TODAY]:true, [y]:true, [d2]:true, [d3]:true, [d5]:true } },
        { id: 'h5', name: 'No Screens Before Bed', category: 'Sleep', target: 5, color: HABIT_COLORS[4], log: { [y]:true, [d3]:true, [d4]:true } },
      ],
      notes: { [TODAY]: 'Focus on shipping the roadmap before lunch so the afternoon feels light and open.' },
    };
  }

  function loadState() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (parsed && Array.isArray(parsed.tasks) && Array.isArray(parsed.habits) && Array.isArray(parsed.blocks)) return parsed;
    } catch (e) {}
    const seeded = seedData(); localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded)); return seeded;
  }
  function saveState() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} }

  let state = loadState();
  let selectedDate = TODAY;
  let activeTab = 'day';
  let taskFilter = 'all';
  let calendarMonth = new Date(fromKey(TODAY).getFullYear(), fromKey(TODAY).getMonth(), 1);

  // Focus Pomodoro Timer
  let timerMode = 'focus';
  let timerSeconds = 25 * 60;
  let timerInterval = null;
  function fmtTimer(s) { return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
  function syncTimerUI() {
    const t = document.getElementById('pomoTime'), b = document.getElementById('pomoToggleBtn');
    if (t) t.textContent = fmtTimer(timerSeconds);
    if (b) b.textContent = timerInterval ? 'Pause' : 'Start';
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg; el.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('hidden'), 2200);
  }
  function computeStreak(h, ref) {
    let s = 0, c = h.log[ref] ? ref : addDays(ref, -1);
    while (h.log[c]) { s++; c = addDays(c, -1); }
    return s;
  }
  function computeBest(h) {
    const ds = Object.keys(h.log).filter((k) => h.log[k]).sort();
    if (!ds.length) return 0;
    let best = 1, cur = 1;
    for (let i = 1; i < ds.length; i++) {
      cur = addDays(ds[i - 1], 1) === ds[i] ? cur + 1 : 1;
      if (cur > best) best = cur;
    }
    return best;
  }
  function weekDaysFrom(k) {
    const m = getMonday(k); return Array.from({ length: 7 }, (_, i) => addDays(m, i));
  }
  function checkSvg(sz = 13) { return `<svg width="${sz}" height="${sz}" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg>`; }
  function closeSvg(sz = 16) { return `<svg width="${sz}" height="${sz}" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12"/></svg>`; }
  function ringSvg(pct, size = 34, color = 'var(--success)') {
    const r = (size - 6) / 2, c = 2 * Math.PI * r, off = c * (1 - pct / 100);
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg);flex-shrink:0;"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--border)" stroke-width="3.5"/><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${off}"/></svg>`;
  }

  function updateHeader() {
    document.getElementById('headerSubtitle').textContent = `${fmtFullDate(selectedDate)}${selectedDate === TODAY ? ' • Today' : ''}`;

    const week = weekDaysFrom(selectedDate);
    const shortNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    document.getElementById('weekStrip').innerHTML = week.map((d, i) => {
      const hasAct = state.tasks.some((t) => t.date === d) || state.blocks.some((b) => b.date === d) || state.habits.some((h) => h.log[d]);
      const cls = ['week-day-pill', d === TODAY ? 'is-today' : '', d === selectedDate ? 'is-selected' : '', hasAct ? 'has-activity' : ''].join(' ');
      return `
        <button type="button" class="${cls}" data-strip-day="${d}" aria-label="${fmtFullDate(d)}">
          <span class="wd-name">${shortNames[i]}</span>
          <span class="wd-num">${fromKey(d).getDate()}</span>
          <span class="wd-dot"></span>
        </button>
      `;
    }).join('');
    document.querySelectorAll('[data-strip-day]').forEach((b) => {
      b.onclick = () => {
        selectedDate = b.dataset.stripDay;
        const dt = fromKey(selectedDate); calendarMonth = new Date(dt.getFullYear(), dt.getMonth(), 1);
        render();
      };
    });

    const dayTasks = state.tasks.filter((t) => t.date === selectedDate);
    const doneT = dayTasks.filter((t) => t.done).length;
    const doneH = state.habits.filter((h) => h.log[selectedDate]).length;
    const totalItems = dayTasks.length + state.habits.length;
    const pct = totalItems ? Math.round(((doneT + doneH) / totalItems) * 100) : 0;

    document.getElementById('summaryStrip').innerHTML = `
      <div class="summary-left">
        <span>Tasks <strong>${doneT}/${dayTasks.length}</strong></span>
        <span>•</span>
        <span>Habits <strong>${doneH}/${state.habits.length}</strong></span>
      </div>
      <div class="summary-ring-wrap">
        ${ringSvg(pct, 30)}
        <strong>${pct}%</strong>
      </div>
    `;

    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.setAttribute('aria-selected', b.dataset.tab === activeTab ? 'true' : 'false');
    });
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

  function openQuickAddSheet() {
    openModal(`
      <div class="section-head">
        <h3>Quick Add</h3>
        <button type="button" id="closeModalBtn" class="ghost-icon">${closeSvg(18)}</button>
      </div>
      <div class="quick-add-grid">
        <button type="button" id="qaTask" class="quick-add-item">
          <span class="quick-add-icon" style="background:color-mix(in srgb,var(--chart-1) 18%,transparent);color:var(--chart-1);">
            <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>
          </span>
          <div><div>New Task</div><div class="muted">Add to ${fmtShortDate(selectedDate)}</div></div>
        </button>
        <button type="button" id="qaBlock" class="quick-add-item">
          <span class="quick-add-icon" style="background:color-mix(in srgb,var(--chart-2) 18%,transparent);color:var(--chart-2);">
            <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
          </span>
          <div><div>Time Block</div><div class="muted">Schedule an hour on the timeline</div></div>
        </button>
        <button type="button" id="qaHabit" class="quick-add-item">
          <span class="quick-add-icon" style="background:color-mix(in srgb,var(--chart-3) 18%,transparent);color:var(--chart-3);">
            <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 2c2.5 3.5 5 5.8 5 9.2a5 5 0 11-10 0c0-2 .8-3.8 2-5.4 0 1.4.8 2.4 2 2.4 0-2.5.4-4.5 1-6.2z"/></svg>
          </span>
          <div><div>New Habit</div><div class="muted">Track daily streaks</div></div>
        </button>
      </div>
    `, (c) => {
      c.querySelector('#closeModalBtn').onclick = closeModal;
      c.querySelector('#qaTask').onclick = () => openTaskModal();
      c.querySelector('#qaBlock').onclick = () => openBlockModal({ title: '', start: 9, duration: 1, category: 'focus' });
      c.querySelector('#qaHabit').onclick = () => openHabitModal();
    });
  }

  function openTaskModal() {
    openModal(`
      <div class="section-head"><h3>Add Task</h3><button type="button" id="closeModalBtn" class="ghost-icon">${closeSvg(18)}</button></div>
      <form id="qaTaskForm" class="stack-sm">
        <div>
          <label class="field-label">Task</label>
          <input id="qtText" type="text" required placeholder="What needs to get done?" class="input-base full-w" />
        </div>
        <div>
          <label class="field-label">Priority</label>
          <select id="qtPrio" class="input-base full-w"><option value="medium">Medium</option><option value="high">High</option><option value="low">Low</option></select>
        </div>
        <div class="modal-footer">
          <span></span>
          <div class="btn-group">
            <button type="button" id="cancelQt" class="subtle-btn">Cancel</button>
            <button type="submit" class="primary-btn">Add Task</button>
          </div>
        </div>
      </form>
    `, (c) => {
      c.querySelector('#qtText').focus();
      c.querySelector('#closeModalBtn').onclick = closeModal;
      c.querySelector('#cancelQt').onclick = closeModal;
      c.querySelector('#qaTaskForm').onsubmit = (e) => {
        e.preventDefault();
        const text = c.querySelector('#qtText').value.trim(); if (!text) return;
        state.tasks.push({ id: uid(), date: selectedDate, text, priority: c.querySelector('#qtPrio').value, done: false });
        saveState(); closeModal(); activeTab = 'day'; render(); showToast('Task added');
      };
    });
  }

  function render() {
    updateHeader();
    const main = document.getElementById('mainContent');
    if (activeTab === 'day') renderDayPlan(main);
    else if (activeTab === 'habits') renderHabits(main);
    else if (activeTab === 'calendar') renderCalendar(main);
    else renderInsights(main);
  }

  function renderDayPlan(container) {
    const priorities = state.priorities[selectedDate] || ['', '', ''];
    const allTasks = state.tasks.filter((t) => t.date === selectedDate);
    const filtered = allTasks.filter((t) => taskFilter === 'active' ? !t.done : taskFilter === 'done' ? t.done : true);
    const blocks = state.blocks.filter((b) => b.date === selectedDate).sort((a, b) => a.start - b.start);
    const doneCount = allTasks.filter((t) => t.done).length;
    const pct = allTasks.length ? Math.round((doneCount / allTasks.length) * 100) : 0;

    container.innerHTML = `
      <div class="day-grid">
        <div class="stack">
          <section class="card pomo-card">
            <div>
              <div class="pomo-label"><span class="dot" style="background:${timerMode === 'focus' ? 'var(--primary)' : 'var(--success)'}"></span>${timerMode === 'focus' ? 'Focus Session' : 'Short Break'}</div>
              <div id="pomoTime" class="pomo-time">${fmtTimer(timerSeconds)}</div>
            </div>
            <div class="btn-group">
              <button type="button" id="pomoModeBtn" class="subtle-btn">${timerMode === 'focus' ? 'Break' : 'Focus'}</button>
              <button type="button" id="pomoResetBtn" class="subtle-btn">Reset</button>
              <button type="button" id="pomoToggleBtn" class="primary-btn">${timerInterval ? 'Pause' : 'Start'}</button>
            </div>
          </section>

          <section class="card section-pad">
            <div class="section-head"><h2>Top 3 Priorities</h2><span class="muted">Focus goals</span></div>
            <div class="stack-sm">
              ${[0, 1, 2].map((i) => `
                <div class="priority-row">
                  <span class="priority-num tabular">${i + 1}</span>
                  <input type="text" data-priority-idx="${i}" value="${escapeHtml(priorities[i] || '')}" placeholder="Set priority #${i + 1}..." class="input-base" />
                </div>
              `).join('')}
            </div>
          </section>

          <section class="card section-pad">
            <div class="section-head">
              <div><h2>Tasks</h2><p class="muted tabular">${doneCount} of ${allTasks.length} completed (${pct}%)</p></div>
              <div class="filter-pills">
                ${['all', 'active', 'done'].map((f) => `<button type="button" data-task-filter="${f}" class="filter-pill ${taskFilter === f ? 'active' : ''}">${f}</button>`).join('')}
              </div>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
            <form id="addTaskForm" class="task-form">
              <input id="newTaskText" type="text" required placeholder="Add a task..." class="input-base" />
              <select id="newTaskPriority" class="input-base" aria-label="Task priority"><option value="medium">Medium</option><option value="high">High</option><option value="low">Low</option></select>
              <button type="submit" class="primary-btn">Add</button>
            </form>
            <div class="stack-sm">
              ${filtered.length === 0 ? `<p class="muted" style="text-align:center;padding:12px 0;">No tasks yet. Tap + to add one.</p>` : filtered.map((t) => {
                const pColor = t.priority === 'high' ? 'var(--error)' : t.priority === 'low' ? 'var(--muted-foreground)' : 'var(--warning)';
                return `
                  <div class="task-item">
                    <button type="button" data-toggle-task="${t.id}" class="check-btn ${t.done ? 'checked' : ''}" aria-label="Toggle task">${t.done ? checkSvg(13) : ''}</button>
                    <span class="task-text ${t.done ? 'done-text' : ''}">${escapeHtml(t.text)}</span>
                    <span class="dot" style="background:${pColor}"></span>
                    <button type="button" data-schedule-task="${t.id}" class="subtle-btn" style="min-height:34px;padding:0 10px;font-size:12px;">Block</button>
                    <button type="button" data-delete-task="${t.id}" class="ghost-icon" aria-label="Delete task">${closeSvg(15)}</button>
                  </div>
                `;
              }).join('')}
            </div>
          </section>

          <section class="card section-pad">
            <div class="section-head"><h2>Daily Habits</h2><button type="button" data-goto-tab="habits" class="link-btn">Manage all</button></div>
            <div class="stack-sm">
              ${state.habits.map((h) => {
                const checked = !!h.log[selectedDate], streak = computeStreak(h, selectedDate);
                return `
                  <button type="button" data-toggle-habit="${h.id}" data-date="${selectedDate}" class="habit-quick-row">
                    <span class="habit-quick-left">
                      <span class="check-btn round" style="${checked ? `background:${h.color};border-color:${h.color};color:var(--background);` : `border-color:${h.color};`}">${checked ? checkSvg(12) : ''}</span>
                      <span>${escapeHtml(h.name)}</span>
                    </span>
                    <span class="muted tabular">${streak > 0 ? `🔥 ${streak}d` : '—'}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </section>

          <section class="card section-pad">
            <div class="section-head"><h2>Daily Reflection</h2><span id="noteSavedHint" class="muted">Auto-saved</span></div>
            <textarea id="dayNotesInput" rows="3" placeholder="Intentions, wins, or notes..." class="input-base full-w">${escapeHtml(state.notes[selectedDate] || '')}</textarea>
          </section>
        </div>

        <section class="card section-pad">
          <div class="section-head">
            <div><h2>Time-Block Schedule</h2><p class="muted">Tap any hour slot to add a block</p></div>
            <button type="button" id="addBlockBtn" class="primary-btn">+ Block</button>
          </div>
          <div class="legend">
            ${Object.values(CATEGORIES).map((v) => `<span class="legend-item"><span class="swatch" style="background:${v.color}"></span>${v.label}</span>`).join('')}
          </div>
          <div>
            ${HOURS.map((hour) => {
              const here = blocks.filter((b) => Math.floor(b.start) === hour);
              return `
                <div class="time-slot" data-slot-hour="${hour}">
                  <div class="time-label">${fmtHour(hour)}</div>
                  <div class="time-body">
                    ${here.map((b) => {
                      const cat = CATEGORIES[b.category] || CATEGORIES.focus;
                      return `
                        <div class="block-chip ${b.done ? 'done' : ''}" data-edit-block="${b.id}" style="background:color-mix(in srgb,${cat.color} 15%,var(--card));border-color:color-mix(in srgb,${cat.color} 45%,var(--border));">
                          <div class="block-info">
                            <span class="dot" style="background:${cat.color}"></span>
                            <div style="min-width:0"><div class="block-title ${b.done ? 'done-text' : ''}">${escapeHtml(b.title)}</div><div class="muted tabular">${fmtTimeRange(b.start, b.duration)} • ${cat.label}</div></div>
                          </div>
                          <button type="button" data-toggle-block="${b.id}" class="check-btn" style="${b.done ? `background:${cat.color};border-color:${cat.color};color:var(--background);` : `border-color:${cat.color};`}">${b.done ? checkSvg(12) : ''}</button>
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

    // Timer
    container.querySelector('#pomoToggleBtn').onclick = () => {
      if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
      else {
        timerInterval = setInterval(() => {
          if (timerSeconds > 0) { timerSeconds--; syncTimerUI(); }
          else { clearInterval(timerInterval); timerInterval = null; showToast(timerMode === 'focus' ? 'Focus done! Take a break.' : 'Break finished!'); syncTimerUI(); }
        }, 1000);
      }
      syncTimerUI();
    };
    container.querySelector('#pomoResetBtn').onclick = () => { clearInterval(timerInterval); timerInterval = null; timerSeconds = timerMode === 'focus' ? 25 * 60 : 5 * 60; syncTimerUI(); };
    container.querySelector('#pomoModeBtn').onclick = () => { clearInterval(timerInterval); timerInterval = null; timerMode = timerMode === 'focus' ? 'break' : 'focus'; timerSeconds = timerMode === 'focus' ? 25 * 60 : 5 * 60; render(); };

    // Tasks / priorities / notes / blocks
    container.querySelectorAll('[data-priority-idx]').forEach((inp) => {
      inp.oninput = () => { if (!state.priorities[selectedDate]) state.priorities[selectedDate] = ['', '', '']; state.priorities[selectedDate][Number(inp.dataset.priorityIdx)] = inp.value; saveState(); };
    });
    container.querySelectorAll('[data-task-filter]').forEach((b) => { b.onclick = () => { taskFilter = b.dataset.taskFilter; render(); }; });
    container.querySelector('#addTaskForm').onsubmit = (e) => {
      e.preventDefault();
      const text = container.querySelector('#newTaskText').value.trim(); if (!text) return;
      state.tasks.push({ id: uid(), date: selectedDate, text, priority: container.querySelector('#newTaskPriority').value, done: false });
      saveState(); render(); showToast('Task added');
    };
    container.querySelectorAll('[data-toggle-task]').forEach((b) => { b.onclick = () => { const t = state.tasks.find((x) => x.id === b.dataset.toggleTask); if (t) { t.done = !t.done; saveState(); render(); } }; });
    container.querySelectorAll('[data-delete-task]').forEach((b) => { b.onclick = () => { state.tasks = state.tasks.filter((x) => x.id !== b.dataset.deleteTask); saveState(); render(); showToast('Task deleted'); }; });
    container.querySelectorAll('[data-schedule-task]').forEach((b) => { b.onclick = () => { const t = state.tasks.find((x) => x.id === b.dataset.scheduleTask); if (t) openBlockModal({ title: t.text, start: 10, duration: 1, category: 'focus' }); }; });
    container.querySelectorAll('[data-toggle-habit]').forEach((b) => { b.onclick = () => { const h = state.habits.find((x) => x.id === b.dataset.toggleHabit); if (h) { h.log[b.dataset.date] = !h.log[b.dataset.date]; saveState(); render(); } }; });
    container.querySelectorAll('[data-goto-tab]').forEach((b) => { b.onclick = () => { activeTab = b.dataset.gotoTab; render(); }; });
    container.querySelector('#dayNotesInput').oninput = (e) => { state.notes[selectedDate] = e.target.value; saveState(); container.querySelector('#noteSavedHint').textContent = 'Saved'; };
    container.querySelector('#addBlockBtn').onclick = () => openBlockModal({ title: '', start: 9, duration: 1, category: 'focus' });
    container.querySelectorAll('[data-slot-hour]').forEach((s) => { s.onclick = (e) => { if (!e.target.closest('[data-edit-block]') && !e.target.closest('[data-toggle-block]')) openBlockModal({ title: '', start: Number(s.dataset.slotHour), duration: 1, category: 'focus' }); }; });
    container.querySelectorAll('[data-toggle-block]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); const x = state.blocks.find((i) => i.id === b.dataset.toggleBlock); if (x) { x.done = !x.done; saveState(); render(); } }; });
    container.querySelectorAll('[data-edit-block]').forEach((el) => { el.onclick = (e) => { if (!e.target.closest('[data-toggle-block]')) { const x = state.blocks.find((i) => i.id === el.dataset.editBlock); if (x) openBlockModal(x); } }; });
  }

  function openBlockModal(block) {
    const isEdit = !!block.id;
    openModal(`
      <div class="section-head"><h3>${isEdit ? 'Edit Time Block' : 'Add Time Block'}</h3><button type="button" id="closeModalBtn" class="ghost-icon">${closeSvg(18)}</button></div>
      <form id="blockForm" class="stack-sm">
        <div><label class="field-label">Title</label><input id="blkTitle" type="text" required value="${escapeHtml(block.title || '')}" placeholder="e.g. Deep work session" class="input-base full-w" /></div>
        <div class="form-row-2">
          <div><label class="field-label">Start Time</label><select id="blkStart" class="input-base full-w">${HOURS.flatMap((h) => [h, h + 0.5]).map((t) => { const hh = Math.floor(t), mm = t % 1 ? '30' : '00'; return `<option value="${t}" ${Number(block.start) === t ? 'selected' : ''}>${hh % 12 || 12}:${mm} ${hh >= 12 ? 'PM' : 'AM'}</option>`; }).join('')}</select></div>
          <div><label class="field-label">Duration</label><select id="blkDur" class="input-base full-w">${[0.5, 1, 1.5, 2, 2.5, 3, 4].map((d) => `<option value="${d}" ${Number(block.duration) === d ? 'selected' : ''}>${d} hr${d === 1 ? '' : 's'}</option>`).join('')}</select></div>
        </div>
        <div><label class="field-label">Category</label><select id="blkCat" class="input-base full-w">${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}" ${block.category === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
        <div class="modal-footer">
          ${isEdit ? `<button type="button" id="deleteBlkBtn" class="ghost-icon" style="color:var(--error);font-size:13px;">Delete</button>` : '<span></span>'}
          <div class="btn-group"><button type="button" id="cancelBlkBtn" class="subtle-btn">Cancel</button><button type="submit" class="primary-btn">${isEdit ? 'Save' : 'Add Block'}</button></div>
        </div>
      </form>
    `, (c) => {
      c.querySelector('#blkTitle').focus(); c.querySelector('#closeModalBtn').onclick = closeModal; c.querySelector('#cancelBlkBtn').onclick = closeModal;
      if (isEdit) c.querySelector('#deleteBlkBtn').onclick = () => { state.blocks = state.blocks.filter((x) => x.id !== block.id); saveState(); closeModal(); render(); showToast('Block deleted'); };
      c.querySelector('#blockForm').onsubmit = (e) => {
        e.preventDefault();
        const title = c.querySelector('#blkTitle').value.trim(); if (!title) return;
        const data = { title, start: Number(c.querySelector('#blkStart').value), duration: Number(c.querySelector('#blkDur').value), category: c.querySelector('#blkCat').value };
        if (isEdit) Object.assign(state.blocks.find((x) => x.id === block.id), data);
        else state.blocks.push({ id: uid(), date: selectedDate, ...data, done: false });
        saveState(); closeModal(); render(); showToast(isEdit ? 'Block updated' : 'Time block added');
      };
    });
  }

  function openHabitModal() {
    openModal(`
      <div class="section-head"><h3>Create Habit</h3><button type="button" id="closeModalBtn" class="ghost-icon">${closeSvg(18)}</button></div>
      <form id="habitForm" class="stack-sm">
        <div><label class="field-label">Habit Name</label><input id="habName" type="text" required placeholder="e.g. Meditate 10 min" class="input-base full-w" /></div>
        <div class="form-row-2">
          <div><label class="field-label">Category</label><input id="habCat" type="text" value="Health" class="input-base full-w" /></div>
          <div><label class="field-label">Days / Week</label><select id="habTarget" class="input-base full-w">${[7,6,5,4,3,2,1].map((n) => `<option value="${n}">${n} days/wk</option>`).join('')}</select></div>
        </div>
        <div class="modal-footer"><span></span><div class="btn-group"><button type="button" id="cancelHabBtn" class="subtle-btn">Cancel</button><button type="submit" class="primary-btn">Create</button></div></div>
      </form>
    `, (c) => {
      c.querySelector('#habName').focus(); c.querySelector('#closeModalBtn').onclick = closeModal; c.querySelector('#cancelHabBtn').onclick = closeModal;
      c.querySelector('#habitForm').onsubmit = (e) => {
        e.preventDefault();
        const name = c.querySelector('#habName').value.trim(); if (!name) return;
        state.habits.push({ id: uid(), name, category: c.querySelector('#habCat').value.trim() || 'General', target: Number(c.querySelector('#habTarget').value), color: HABIT_COLORS[state.habits.length % HABIT_COLORS.length], log: {} });
        saveState(); closeModal(); activeTab = 'habits'; render(); showToast('Habit created');
      };
    });
  }

  function renderHabits(container) {
    const week = weekDaysFrom(selectedDate), dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const last28 = Array.from({ length: 28 }, (_, i) => addDays(TODAY, i - 27));
    const goal = state.habits.reduce((a, h) => a + (h.target || 7), 0);
    const done = state.habits.reduce((a, h) => a + week.filter((d) => h.log[d]).length, 0);
    const rate = goal ? Math.min(100, Math.round((done / goal) * 100)) : 0;

    container.innerHTML = `
      <div class="stack">
        <div class="card section-pad">
          <div class="section-head">
            <div style="display:flex;align-items:center;gap:12px;">
              ${ringSvg(rate, 44)}
              <div><h2>Habit Tracker</h2><p class="muted tabular">${fmtShortDate(week[0])} – ${fmtShortDate(week[6])} • ${rate}% weekly goal</p></div>
            </div>
            <button type="button" id="addHabitBtn" class="primary-btn">+ Habit</button>
          </div>
        </div>

        <section class="card table-wrap">
          <table class="habit-table">
            <thead>
              <tr>
                <th class="name-col">Habit</th>
                ${week.map((d, i) => `<th class="center" style="${d === TODAY ? 'color:var(--primary);font-weight:700;' : ''}">${dayNames[i]}<br>${fromKey(d).getDate()}</th>`).join('')}
                <th class="center">Week</th><th class="center">Streak</th><th></th>
              </tr>
            </thead>
            <tbody>
              ${state.habits.map((h) => {
                const dw = week.filter((d) => h.log[d]).length, pct = Math.min(100, Math.round((dw / (h.target || 7)) * 100));
                return `
                  <tr>
                    <td class="name-col"><div style="display:flex;align-items:center;gap:10px;"><span class="dot" style="background:${h.color}"></span><div><div style="font-weight:550;">${escapeHtml(h.name)}</div><div class="muted">${escapeHtml(h.category)} • ${h.target}/wk</div></div></div></td>
                    ${week.map((d) => { const on = !!h.log[d]; return `<td class="center"><button type="button" data-habit-cell="${h.id}" data-date="${d}" class="habit-cell-btn" style="${on ? `background:${h.color};border-color:${h.color};` : ''}">${on ? checkSvg(15) : ''}</button></td>`; }).join('')}
                    <td class="center"><div class="tabular" style="font-size:12px;font-weight:600;">${dw}/${h.target}</div><div class="progress-track" style="width:52px;margin:4px auto 0;"><div class="progress-fill" style="width:${pct}%;background:${h.color}"></div></div></td>
                    <td class="center tabular" style="white-space:nowrap;"><div style="font-size:12.5px;font-weight:650;">🔥 ${computeStreak(h, TODAY)}d</div><div class="muted">Best ${computeBest(h)}d</div></td>
                    <td class="center"><button type="button" data-delete-habit="${h.id}" class="ghost-icon" aria-label="Delete habit">${closeSvg(15)}</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </section>

        <section class="card section-pad">
          <div class="section-head"><h3>28-Day Consistency</h3><span class="muted">Tap any day to open</span></div>
          <div class="heatmap-grid">
            ${last28.map((d) => {
              const n = state.habits.filter((h) => h.log[d]).length, r = state.habits.length ? n / state.habits.length : 0;
              const a = r === 0 ? 0 : r < 0.34 ? 28 : r < 0.67 ? 58 : r < 1 ? 80 : 100;
              return `<button type="button" data-jump-date="${d}" class="heatmap-cell" style="background:${a ? `color-mix(in srgb,var(--success) ${a}%,transparent)` : 'var(--background)'};border-color:${d === TODAY ? 'var(--primary)' : 'var(--border)'};color:${a >= 80 ? 'var(--background)' : 'var(--foreground)'};">${fromKey(d).getDate()}</button>`;
            }).join('')}
          </div>
        </section>
      </div>
    `;
    container.querySelector('#addHabitBtn').onclick = openHabitModal;
    container.querySelectorAll('[data-habit-cell]').forEach((b) => { b.onclick = () => { const h = state.habits.find((x) => x.id === b.dataset.habitCell); if (h) { h.log[b.dataset.date] = !h.log[b.dataset.date]; saveState(); render(); } }; });
    container.querySelectorAll('[data-delete-habit]').forEach((b) => { b.onclick = () => { state.habits = state.habits.filter((x) => x.id !== b.dataset.deleteHabit); saveState(); render(); showToast('Habit removed'); }; });
    container.querySelectorAll('[data-jump-date]').forEach((b) => { b.onclick = () => { selectedDate = b.dataset.jumpDate; activeTab = 'day'; render(); }; });
  }

  function renderCalendar(container) {
    const year = calendarMonth.getFullYear(), month = calendarMonth.getMonth(), first = new Date(year, month, 1);
    const offset = (first.getDay() + 6) % 7, dim = new Date(year, month + 1, 0).getDate();
    const cells = [...Array(offset).fill(null), ...Array.from({ length: dim }, (_, i) => toKey(new Date(year, month, i + 1)))];
    const selTasks = state.tasks.filter((t) => t.date === selectedDate);
    const selBlocks = state.blocks.filter((b) => b.date === selectedDate).sort((a, b) => a.start - b.start);

    container.innerHTML = `
      <div class="cal-layout">
        <section class="card section-pad">
          <div class="section-head">
            <h2>${first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
            <div class="btn-group"><button id="prevMonthBtn" class="subtle-btn">Prev</button><button id="nextMonthBtn" class="subtle-btn">Next</button></div>
          </div>
          <div class="cal-weekdays">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d) => `<div>${d}</div>`).join('')}</div>
          <div class="cal-days">
            ${cells.map((k) => {
              if (!k) return '<div></div>';
              const isT = k === TODAY, isS = k === selectedDate;
              return `<button type="button" data-cal-day="${k}" class="cal-day ${isS ? 'selected' : ''}" style="${isT && !isS ? 'border-color:var(--primary);' : ''}">
                <span class="tabular" style="font-size:12.5px;font-weight:${isT ? '700' : '550'};color:${isT ? 'var(--primary)' : 'inherit'};">${fromKey(k).getDate()}</span>
                <span class="cal-dots">
                  ${state.tasks.some((t) => t.date === k) ? '<span class="dot" style="background:var(--chart-1)"></span>' : ''}
                  ${state.blocks.some((b) => b.date === k) ? '<span class="dot" style="background:var(--chart-2)"></span>' : ''}
                  ${state.habits.some((h) => h.log[k]) ? '<span class="dot" style="background:var(--chart-3)"></span>' : ''}
                </span>
              </button>`;
            }).join('')}
          </div>
        </section>
        <aside class="card section-pad">
          <div><h3 style="margin:0;">${fmtFullDate(selectedDate)}</h3><p class="muted tabular">${selTasks.length} tasks • ${selBlocks.length} blocks</p></div>
          <button id="openDayPlanBtn" class="primary-btn full-w">Open in Day Plan</button>
          <div class="stack-sm">
            <h4 class="snap-head">Scheduled Blocks</h4>
            ${selBlocks.length ? selBlocks.map((b) => `<div class="cal-snapshot-block"><div style="font-weight:550;">${escapeHtml(b.title)}</div><div class="muted tabular">${fmtTimeRange(b.start, b.duration)}</div></div>`).join('') : '<p class="muted">No blocks scheduled.</p>'}
          </div>
        </aside>
      </div>
    `;
    container.querySelector('#prevMonthBtn').onclick = () => { calendarMonth = new Date(year, month - 1, 1); render(); };
    container.querySelector('#nextMonthBtn').onclick = () => { calendarMonth = new Date(year, month + 1, 1); render(); };
    container.querySelectorAll('[data-cal-day]').forEach((b) => { b.onclick = () => { selectedDate = b.dataset.calDay; render(); }; });
    container.querySelector('#openDayPlanBtn').onclick = () => { activeTab = 'day'; render(); };
  }

  function renderInsights(container) {
    const week = weekDaysFrom(selectedDate);
    const wTasks = state.tasks.filter((t) => week.includes(t.date)), wDone = wTasks.filter((t) => t.done).length;
    const wHrs = state.blocks.filter((b) => week.includes(b.date)).reduce((a, b) => a + Number(b.duration || 0), 0);
    const bestStreak = state.habits.reduce((mx, h) => Math.max(mx, computeStreak(h, TODAY)), 0);
    const hDone = state.habits.reduce((a, h) => a + week.filter((d) => h.log[d]).length, 0);
    const hGoal = state.habits.reduce((a, h) => a + (h.target || 7), 0);
    const hRate = hGoal ? Math.min(100, Math.round((hDone / hGoal) * 100)) : 0;
    const counts = week.map((d) => ({
      label: fromKey(d).toLocaleDateString(undefined, { weekday: 'short' }),
      tasks: state.tasks.filter((t) => t.date === d && t.done).length,
      habits: state.habits.filter((h) => h.log[d]).length,
      isToday: d === TODAY,
    }));
    const maxVal = Math.max(3, ...counts.map((c) => Math.max(c.tasks, c.habits)));

    container.innerHTML = `
      <div class="stack">
        <div class="metrics-grid">
          <div class="card metric-card"><div class="muted">Tasks Done</div><div class="metric-val">${wDone}<span> / ${wTasks.length}</span></div></div>
          <div class="card metric-card"><div class="muted">Habit Rate</div><div class="metric-val">${hRate}%</div></div>
          <div class="card metric-card"><div class="muted">Time Blocked</div><div class="metric-val">${wHrs.toFixed(wHrs % 1 ? 1 : 0)}h</div></div>
          <div class="card metric-card"><div class="muted">Active Streak</div><div class="metric-val">🔥 ${bestStreak}d</div></div>
        </div>
        <section class="card section-pad">
          <div class="section-head">
            <div><h2>Weekly Completions</h2><p class="muted">Tasks and habits per day</p></div>
            <div class="legend" style="border:none;padding:0;"><span class="legend-item"><span class="swatch" style="background:var(--chart-1)"></span>Tasks</span><span class="legend-item"><span class="swatch" style="background:var(--chart-3)"></span>Habits</span></div>
          </div>
          <svg viewBox="0 0 560 190" style="width:100%;height:auto;" role="img" aria-label="Weekly completions chart">
            ${[0, 0.5, 1].map((f) => `<line x1="28" y1="${150 - f * 120}" x2="540" y2="${150 - f * 120}" stroke="var(--border)" stroke-dasharray="${f ? '3 3' : ''}"/>`).join('')}
            ${counts.map((c, i) => {
              const x = 52 + i * 70, tH = (c.tasks / maxVal) * 120, hH = (c.habits / maxVal) * 120;
              return `<g><rect x="${x}" y="${150 - tH}" width="18" height="${tH}" rx="5" fill="var(--chart-1)"/><rect x="${x + 22}" y="${150 - hH}" width="18" height="${hH}" rx="5" fill="var(--chart-3)"/><text x="${x + 20}" y="172" text-anchor="middle" font-size="12" fill="${c.isToday ? 'var(--foreground)' : 'var(--muted-foreground)'}" font-weight="${c.isToday ? '600' : '400'}">${c.label}</text></g>`;
            }).join('')}
          </svg>
        </section>
        <section class="card section-pad">
          <h2>Data & Backup</h2>
          <p class="muted">Saved automatically on your Android device (localStorage + offline cache).</p>
          <div class="btn-group" style="flex-wrap:wrap;">
            <button type="button" id="exportBtn" class="subtle-btn">Export JSON</button>
            <label class="subtle-btn" style="cursor:pointer;">Import JSON<input id="importInput" type="file" accept="application/json" class="hidden"/></label>
            <button type="button" id="resetBtn" class="subtle-btn" style="color:var(--error);">Reset Demo</button>
          </div>
        </section>
      </div>
    `;
    container.querySelector('#exportBtn').onclick = () => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
      a.download = `dayflow-backup-${TODAY}.json`; a.click(); showToast('Backup exported');
    };
    container.querySelector('#importInput').onchange = (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (Array.isArray(d.tasks) && Array.isArray(d.habits)) { state = d; saveState(); render(); showToast('Backup imported'); } } catch { showToast('Invalid JSON'); } };
      r.readAsText(f);
    };
    container.querySelector('#resetBtn').onclick = () => { state = seedData(); selectedDate = TODAY; saveState(); render(); showToast('Demo restored'); };
  }

  document.querySelectorAll('.tab-btn').forEach((b) => { b.onclick = () => { activeTab = b.dataset.tab; render(); }; });
  document.getElementById('fabBtn').onclick = openQuickAddSheet;
  document.getElementById('todayBtn').onclick = () => { selectedDate = TODAY; const dt = fromKey(TODAY); calendarMonth = new Date(dt.getFullYear(), dt.getMonth(), 1); render(); };
  document.getElementById('themeToggleBtn').onclick = () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next); applyTheme(next);
  };

  render();
})();
