(function () {
  const STORAGE_KEY = 'dayflow_planner_v1';
  const THEME_KEY = 'dayflow_theme';

  const CATEGORIES = {
    focus:    { label: 'Focus',    color: 'var(--chart-1)' },
    meeting:  { label: 'Meeting',  color: 'var(--chart-2)' },
    wellness: { label: 'Wellness', color: 'var(--chart-3)' },
    personal: { label: 'Personal', color: 'var(--chart-4)' },
    break:    { label: 'Break',    color: 'var(--chart-5)' },
  };

  const HABIT_COLORS = [
    'var(--chart-1)',
    'var(--chart-3)',
    'var(--chart-2)',
    'var(--chart-4)',
    'var(--chart-5)',
  ];

  const HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 06:00 - 23:00

  // Theme handling
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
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

  // Date helpers
  function toKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  function fromKey(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  function addDays(key, delta) {
    const dt = fromKey(key);
    dt.setDate(dt.getDate() + delta);
    return toKey(dt);
  }
  function getMonday(key) {
    const dt = fromKey(key);
    const day = dt.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    dt.setDate(dt.getDate() + diff);
    return toKey(dt);
  }
  function fmtFullDate(key) {
    return fromKey(key).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }
  function fmtShortDate(key) {
    return fromKey(key).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  function fmtHour(h) {
    const suffix = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    return `${hour12}:00 ${suffix}`;
  }
  function fmtTimeRange(startHour, duration) {
    const fmt = (val) => {
      const hh = Math.floor(val);
      const mm = Math.round((val - hh) * 60);
      const suffix = hh >= 12 && hh < 24 ? 'PM' : 'AM';
      const h12 = hh % 12 === 0 ? 12 : hh % 12;
      return `${h12}:${String(mm).padStart(2, '0')} ${suffix}`;
    };
    return `${fmt(startHour)} – ${fmt(startHour + duration)}`;
  }
  function uid() {
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }
  function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  const TODAY = toKey(new Date());

  function seedData() {
    const yesterday = addDays(TODAY, -1);
    const d2 = addDays(TODAY, -2);
    const d3 = addDays(TODAY, -3);
    const d4 = addDays(TODAY, -4);
    const d5 = addDays(TODAY, -5);
    const tomorrow = addDays(TODAY, 1);

    return {
      priorities: {
        [TODAY]: ['Finish weekly sprint roadmap', '30-minute workout before evening', 'Review and reply to pending emails'],
      },
      tasks: [
        { id: uid(), date: TODAY, text: 'Draft project milestones & timeline', priority: 'high', tag: 'focus', done: true },
        { id: uid(), date: TODAY, text: 'Clear inbox and flag urgent threads', priority: 'medium', tag: 'focus', done: true },
        { id: uid(), date: TODAY, text: 'Prepare talking points for 2 PM sync', priority: 'high', tag: 'meeting', done: false },
        { id: uid(), date: TODAY, text: 'Grocery run for meal prep', priority: 'low', tag: 'personal', done: false },
        { id: uid(), date: TODAY, text: 'Evening walk & stretch', priority: 'medium', tag: 'wellness', done: false },
        { id: uid(), date: yesterday, text: 'Organize weekly finances', priority: 'medium', tag: 'personal', done: true },
        { id: uid(), date: yesterday, text: 'Refactor notes into action items', priority: 'high', tag: 'focus', done: true },
        { id: uid(), date: d2, text: 'Plan weekend schedule', priority: 'low', tag: 'personal', done: true },
        { id: uid(), date: tomorrow, text: 'Deep work on core feature', priority: 'high', tag: 'focus', done: false },
      ],
      blocks: [
        { id: uid(), date: TODAY, title: 'Morning Routine & Journaling', start: 7, duration: 1, category: 'wellness', done: true },
        { id: uid(), date: TODAY, title: 'Deep Work: Sprint Roadmap', start: 9, duration: 2, category: 'focus', done: true },
        { id: uid(), date: TODAY, title: 'Lunch & Recharge Walk', start: 12.5, duration: 1, category: 'break', done: false },
        { id: uid(), date: TODAY, title: 'Team Check-in Sync', start: 14, duration: 1, category: 'meeting', done: false },
        { id: uid(), date: TODAY, title: 'Strength Training / Run', start: 17.5, duration: 1, category: 'wellness', done: false },
        { id: uid(), date: TODAY, title: 'Read 20 pages', start: 21, duration: 0.5, category: 'personal', done: false },
        { id: uid(), date: yesterday, title: 'Weekly Planning Session', start: 9, duration: 1.5, category: 'focus', done: true },
        { id: uid(), date: yesterday, title: 'Yoga Flow', start: 18, duration: 1, category: 'wellness', done: true },
        { id: uid(), date: d2, title: 'Creative Study Block', start: 10, duration: 2, category: 'focus', done: true },
        { id: uid(), date: tomorrow, title: 'Focused Build Session', start: 9, duration: 2, category: 'focus', done: false },
      ],
      habits: [
        { id: 'h1', name: 'Drink 2.5L Water', category: 'Health', target: 7, color: HABIT_COLORS[0], log: { [TODAY]: true, [yesterday]: true, [d2]: true, [d3]: true, [d4]: true, [d5]: true } },
        { id: 'h2', name: 'Exercise 30 min', category: 'Fitness', target: 5, color: HABIT_COLORS[1], log: { [yesterday]: true, [d2]: true, [d4]: true, [d5]: true } },
        { id: 'h3', name: 'Read 20 pages', category: 'Growth', target: 6, color: HABIT_COLORS[2], log: { [TODAY]: true, [yesterday]: true, [d3]: true, [d4]: true } },
        { id: 'h4', name: 'Morning Planning', category: 'Focus', target: 7, color: HABIT_COLORS[3], log: { [TODAY]: true, [yesterday]: true, [d2]: true, [d3]: true, [d5]: true } },
        { id: 'h5', name: 'No Screens Before Bed', category: 'Sleep', target: 5, color: HABIT_COLORS[4], log: { [yesterday]: true, [d3]: true, [d4]: true } },
      ],
      notes: {
        [TODAY]: 'Focus on shipping the roadmap before lunch so the afternoon feels light and open.',
      },
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.tasks) && Array.isArray(parsed.habits) && Array.isArray(parsed.blocks)) {
          return parsed;
        }
      }
    } catch (e) {}
    const seeded = seedData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  let state = loadState();
  let selectedDate = TODAY;
  let activeTab = 'day';
  let taskFilter = 'all';
  let calendarMonth = new Date(fromKey(TODAY).getFullYear(), fromKey(TODAY).getMonth(), 1);

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('hidden'), 2200);
  }

  function computeHabitStreak(habit, refDate) {
    let streak = 0;
    let cursor = habit.log[refDate] ? refDate : addDays(refDate, -1);
    while (habit.log[cursor]) {
      streak++;
      cursor = addDays(cursor, -1);
    }
    return streak;
  }

  function computeBestStreak(habit) {
    const dates = Object.keys(habit.log).filter((k) => habit.log[k]).sort();
    if (!dates.length) return 0;
    let best = 1, cur = 1;
    for (let i = 1; i < dates.length; i++) {
      if (addDays(dates[i - 1], 1) === dates[i]) {
        cur++;
        if (cur > best) best = cur;
      } else cur = 1;
    }
    return best;
  }

  function weekDaysFrom(dateKey) {
    const mon = getMonday(dateKey);
    return Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  }

  function checkSvg(size = 12) {
    return `<svg width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg>`;
  }
  function closeSvg(size = 14) {
    return `<svg width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12"/></svg>`;
  }

  function updateHeader() {
    document.getElementById('headerSubtitle').textContent =
      `${fmtFullDate(selectedDate)}${selectedDate === TODAY ? ' • Today' : ''}`;

    const dayTasks = state.tasks.filter((t) => t.date === selectedDate);
    const doneTasks = dayTasks.filter((t) => t.done).length;
    const doneHabits = state.habits.filter((h) => h.log[selectedDate]).length;
    const totalHrs = state.blocks.filter((b) => b.date === selectedDate).reduce((a, b) => a + Number(b.duration || 0), 0);

    document.getElementById('summaryStrip').innerHTML = `
      <span>Tasks <strong>${doneTasks}/${dayTasks.length}</strong></span>
      <span>•</span>
      <span>Habits <strong>${doneHabits}/${state.habits.length}</strong></span>
      <span>•</span>
      <span>Planned <strong>${totalHrs.toFixed(totalHrs % 1 ? 1 : 0)}h</strong></span>
    `;

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.setAttribute('aria-selected', btn.dataset.tab === activeTab ? 'true' : 'false');
    });
  }

  // Modal
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalCard = document.getElementById('modalCard');
  function openModal(html, onMount) {
    modalCard.innerHTML = html;
    modalBackdrop.classList.remove('hidden');
    if (onMount) onMount(modalCard);
  }
  function closeModal() {
    modalBackdrop.classList.add('hidden');
    modalCard.innerHTML = '';
  }
  modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modalBackdrop.classList.contains('hidden')) closeModal(); });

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
    const allDayTasks = state.tasks.filter((t) => t.date === selectedDate);
    const filteredTasks = allDayTasks.filter((t) => taskFilter === 'active' ? !t.done : taskFilter === 'done' ? t.done : true);
    const dayBlocks = state.blocks.filter((b) => b.date === selectedDate).sort((a, b) => a.start - b.start);
    const doneCount = allDayTasks.filter((t) => t.done).length;
    const pct = allDayTasks.length ? Math.round((doneCount / allDayTasks.length) * 100) : 0;

    container.innerHTML = `
      <div class="day-grid">
        <div class="stack">
          <section class="card section-pad">
            <div class="section-head">
              <h2>Top 3 Priorities</h2>
              <span class="muted">Focus goals</span>
            </div>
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
              <div>
                <h2>Tasks</h2>
                <p class="muted tabular">${doneCount} of ${allDayTasks.length} completed (${pct}%)</p>
              </div>
              <div class="filter-pills">
                ${['all', 'active', 'done'].map((f) => `<button type="button" data-task-filter="${f}" class="filter-pill ${taskFilter === f ? 'active' : ''}">${f}</button>`).join('')}
              </div>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
            <form id="addTaskForm" class="task-form">
              <input id="newTaskText" type="text" required placeholder="Add a task for this day..." class="input-base" />
              <select id="newTaskPriority" class="input-base" aria-label="Task priority">
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="low">Low</option>
              </select>
              <button type="submit" class="primary-btn">Add</button>
            </form>
            <div class="stack-sm">
              ${filteredTasks.length === 0 ? `<p class="muted" style="text-align:center;padding:12px 0;">No tasks here yet.</p>` : filteredTasks.map((t) => {
                const pColor = t.priority === 'high' ? 'var(--error)' : t.priority === 'low' ? 'var(--muted-foreground)' : 'var(--warning)';
                return `
                  <div class="task-item">
                    <button type="button" data-toggle-task="${t.id}" class="check-btn ${t.done ? 'checked' : ''}" aria-label="Toggle task">${t.done ? checkSvg(12) : ''}</button>
                    <span class="task-text ${t.done ? 'done-text' : ''}">${escapeHtml(t.text)}</span>
                    <span class="dot" style="background:${pColor}" title="${t.priority} priority"></span>
                    <button type="button" data-schedule-task="${t.id}" class="subtle-btn">Schedule</button>
                    <button type="button" data-delete-task="${t.id}" class="ghost-icon" aria-label="Delete task">${closeSvg(14)}</button>
                  </div>
                `;
              }).join('')}
            </div>
          </section>

          <section class="card section-pad">
            <div class="section-head">
              <h2>Daily Habits</h2>
              <button type="button" data-goto-tab="habits" class="link-btn">Manage all</button>
            </div>
            <div class="stack-sm">
              ${state.habits.length === 0 ? `<p class="muted">No habits yet. Go to Habits to create one.</p>` : state.habits.map((h) => {
                const checked = !!h.log[selectedDate];
                const streak = computeHabitStreak(h, selectedDate);
                return `
                  <button type="button" data-toggle-habit="${h.id}" data-date="${selectedDate}" class="habit-quick-row">
                    <span class="habit-quick-left">
                      <span class="check-btn round" style="${checked ? `background:${h.color};border-color:${h.color};color:var(--background);` : `border-color:${h.color};`}">${checked ? checkSvg(11) : ''}</span>
                      <span>${escapeHtml(h.name)}</span>
                    </span>
                    <span class="muted tabular">${streak > 0 ? `🔥 ${streak}d` : '—'}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </section>

          <section class="card section-pad">
            <div class="section-head">
              <h2>Daily Reflection & Notes</h2>
              <span id="noteSavedHint" class="muted">Auto-saved</span>
            </div>
            <textarea id="dayNotesInput" rows="3" placeholder="Intentions, wins, or quick thoughts for today..." class="input-base full-w">${escapeHtml(state.notes[selectedDate] || '')}</textarea>
          </section>
        </div>

        <section class="card section-pad">
          <div class="section-head">
            <div>
              <h2>Time-Block Schedule</h2>
              <p class="muted">Click any hour slot to add a block, or click a block to edit</p>
            </div>
            <button type="button" id="addBlockBtn" class="primary-btn">+ Add Block</button>
          </div>
          <div class="legend">
            ${Object.values(CATEGORIES).map((v) => `<span class="legend-item"><span class="swatch" style="background:${v.color}"></span>${v.label}</span>`).join('')}
          </div>
          <div>
            ${HOURS.map((hour) => {
              const blocksHere = dayBlocks.filter((b) => Math.floor(b.start) === hour);
              return `
                <div class="time-slot" data-slot-hour="${hour}">
                  <div class="time-label">${fmtHour(hour)}</div>
                  <div class="time-body">
                    ${blocksHere.map((b) => {
                      const cat = CATEGORIES[b.category] || CATEGORIES.focus;
                      return `
                        <div class="block-chip ${b.done ? 'done' : ''}" data-edit-block="${b.id}" style="background:color-mix(in srgb, ${cat.color} 14%, var(--card));border-color:color-mix(in srgb, ${cat.color} 45%, var(--border));">
                          <div class="block-info">
                            <span class="dot" style="background:${cat.color}"></span>
                            <div style="min-width:0">
                              <div class="block-title ${b.done ? 'done-text' : ''}">${escapeHtml(b.title)}</div>
                              <div class="muted tabular">${fmtTimeRange(b.start, b.duration)} • ${cat.label}</div>
                            </div>
                          </div>
                          <button type="button" data-toggle-block="${b.id}" class="check-btn" aria-label="Toggle block complete" style="${b.done ? `background:${cat.color};border-color:${cat.color};color:var(--background);` : `border-color:${cat.color};`}">${b.done ? checkSvg(11) : ''}</button>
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

    container.querySelectorAll('[data-priority-idx]').forEach((inp) => {
      inp.oninput = () => {
        if (!state.priorities[selectedDate]) state.priorities[selectedDate] = ['', '', ''];
        state.priorities[selectedDate][Number(inp.dataset.priorityIdx)] = inp.value;
        saveState();
      };
    });
    container.querySelectorAll('[data-task-filter]').forEach((btn) => {
      btn.onclick = () => { taskFilter = btn.dataset.taskFilter; render(); };
    });
    container.querySelector('#addTaskForm').onsubmit = (e) => {
      e.preventDefault();
      const text = container.querySelector('#newTaskText').value.trim();
      const priority = container.querySelector('#newTaskPriority').value;
      if (!text) return;
      state.tasks.push({ id: uid(), date: selectedDate, text, priority, tag: 'focus', done: false });
      saveState(); render(); showToast('Task added');
    };
    container.querySelectorAll('[data-toggle-task]').forEach((btn) => {
      btn.onclick = () => {
        const t = state.tasks.find((x) => x.id === btn.dataset.toggleTask);
        if (t) { t.done = !t.done; saveState(); render(); }
      };
    });
    container.querySelectorAll('[data-delete-task]').forEach((btn) => {
      btn.onclick = () => {
        state.tasks = state.tasks.filter((x) => x.id !== btn.dataset.deleteTask);
        saveState(); render(); showToast('Task deleted');
      };
    });
    container.querySelectorAll('[data-schedule-task]').forEach((btn) => {
      btn.onclick = () => {
        const t = state.tasks.find((x) => x.id === btn.dataset.scheduleTask);
        if (t) openBlockModal({ title: t.text, start: 10, duration: 1, category: 'focus' });
      };
    });
    container.querySelectorAll('[data-toggle-habit]').forEach((btn) => {
      btn.onclick = () => {
        const h = state.habits.find((x) => x.id === btn.dataset.toggleHabit);
        if (h) { h.log[btn.dataset.date] = !h.log[btn.dataset.date]; saveState(); render(); }
      };
    });
    container.querySelectorAll('[data-goto-tab]').forEach((btn) => {
      btn.onclick = () => { activeTab = btn.dataset.gotoTab; render(); };
    });
    container.querySelector('#dayNotesInput').oninput = (e) => {
      state.notes[selectedDate] = e.target.value;
      saveState();
      container.querySelector('#noteSavedHint').textContent = 'Saved';
    };
    container.querySelector('#addBlockBtn').onclick = () => openBlockModal({ title: '', start: 9, duration: 1, category: 'focus' });
    container.querySelectorAll('[data-slot-hour]').forEach((slot) => {
      slot.onclick = (e) => {
        if (e.target.closest('[data-edit-block]') || e.target.closest('[data-toggle-block]')) return;
        openBlockModal({ title: '', start: Number(slot.dataset.slotHour), duration: 1, category: 'focus' });
      };
    });
    container.querySelectorAll('[data-toggle-block]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const b = state.blocks.find((x) => x.id === btn.dataset.toggleBlock);
        if (b) { b.done = !b.done; saveState(); render(); }
      };
    });
    container.querySelectorAll('[data-edit-block]').forEach((el) => {
      el.onclick = (e) => {
        if (e.target.closest('[data-toggle-block]')) return;
        const b = state.blocks.find((x) => x.id === el.dataset.editBlock);
        if (b) openBlockModal(b);
      };
    });
  }

  function openBlockModal(block) {
    const isEdit = !!block.id;
    openModal(`
      <div class="section-head">
        <h3>${isEdit ? 'Edit Time Block' : 'Add Time Block'}</h3>
        <button type="button" id="closeModalBtn" class="ghost-icon">${closeSvg(16)}</button>
      </div>
      <form id="blockForm" class="stack-sm">
        <div>
          <label class="field-label">Title</label>
          <input id="blkTitle" type="text" required value="${escapeHtml(block.title || '')}" placeholder="e.g. Deep work session" class="input-base full-w" />
        </div>
        <div class="form-row-2">
          <div>
            <label class="field-label">Start Time</label>
            <select id="blkStart" class="input-base full-w">
              ${HOURS.flatMap((h) => [h, h + 0.5]).map((t) => {
                const hh = Math.floor(t), mm = (t % 1) ? '30' : '00';
                const suf = hh >= 12 ? 'PM' : 'AM', h12 = hh % 12 === 0 ? 12 : hh % 12;
                return `<option value="${t}" ${Number(block.start) === t ? 'selected' : ''}>${h12}:${mm} ${suf}</option>`;
              }).join('')}
            </select>
          </div>
          <div>
            <label class="field-label">Duration</label>
            <select id="blkDur" class="input-base full-w">
              ${[0.5, 1, 1.5, 2, 2.5, 3, 4].map((d) => `<option value="${d}" ${Number(block.duration) === d ? 'selected' : ''}>${d} hr${d === 1 ? '' : 's'}</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <label class="field-label">Category</label>
          <select id="blkCat" class="input-base full-w">
            ${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}" ${block.category === k ? 'selected' : ''}>${v.label}</option>`).join('')}
          </select>
        </div>
        <div class="modal-footer">
          ${isEdit ? `<button type="button" id="deleteBlkBtn" class="ghost-icon" style="color:var(--error);font-size:12px;">Delete</button>` : '<span></span>'}
          <div class="btn-group">
            <button type="button" id="cancelBlkBtn" class="subtle-btn">Cancel</button>
            <button type="submit" class="primary-btn">${isEdit ? 'Save' : 'Add Block'}</button>
          </div>
        </div>
      </form>
    `, (card) => {
      card.querySelector('#blkTitle').focus();
      card.querySelector('#closeModalBtn').onclick = closeModal;
      card.querySelector('#cancelBlkBtn').onclick = closeModal;
      if (isEdit) {
        card.querySelector('#deleteBlkBtn').onclick = () => {
          state.blocks = state.blocks.filter((x) => x.id !== block.id);
          saveState(); closeModal(); render(); showToast('Block deleted');
        };
      }
      card.querySelector('#blockForm').onsubmit = (e) => {
        e.preventDefault();
        const title = card.querySelector('#blkTitle').value.trim();
        const start = Number(card.querySelector('#blkStart').value);
        const duration = Number(card.querySelector('#blkDur').value);
        const category = card.querySelector('#blkCat').value;
        if (!title) return;
        if (isEdit) {
          const target = state.blocks.find((x) => x.id === block.id);
          if (target) Object.assign(target, { title, start, duration, category });
          showToast('Block updated');
        } else {
          state.blocks.push({ id: uid(), date: selectedDate, title, start, duration, category, done: false });
          showToast('Time block added');
        }
        saveState(); closeModal(); render();
      };
    });
  }

  function renderHabits(container) {
    const week = weekDaysFrom(selectedDate);
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const last28 = Array.from({ length: 28 }, (_, i) => addDays(TODAY, i - 27));
    const totalGoal = state.habits.reduce((a, h) => a + (h.target || 7), 0);
    const totalDone = state.habits.reduce((a, h) => a + week.filter((d) => h.log[d]).length, 0);
    const rate = totalGoal ? Math.min(100, Math.round((totalDone / totalGoal) * 100)) : 0;

    container.innerHTML = `
      <div class="stack">
        <div class="card section-pad">
          <div class="section-head">
            <div>
              <h2>Habit Tracker</h2>
              <p class="muted tabular">Week of ${fmtShortDate(week[0])} – ${fmtShortDate(week[6])} • ${rate}% of weekly target hit</p>
            </div>
            <button type="button" id="addHabitBtn" class="primary-btn">+ New Habit</button>
          </div>
        </div>

        <section class="card table-wrap">
          <table class="habit-table">
            <thead>
              <tr>
                <th class="name-col">Habit</th>
                ${week.map((d, i) => `<th class="center" style="${d === TODAY ? 'color:var(--primary);font-weight:700;' : ''}">${dayNames[i]}<br>${fromKey(d).getDate()}</th>`).join('')}
                <th class="center">Week</th>
                <th class="center">Streak</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${state.habits.length === 0 ? `<tr><td colspan="11" class="center muted" style="padding:28px;">No habits yet. Click "+ New Habit" to get started.</td></tr>` : state.habits.map((h) => {
                const doneWk = week.filter((d) => h.log[d]).length;
                const streak = computeHabitStreak(h, TODAY);
                const best = computeBestStreak(h);
                const pct = Math.min(100, Math.round((doneWk / (h.target || 7)) * 100));
                return `
                  <tr>
                    <td class="name-col">
                      <div style="display:flex;align-items:center;gap:10px;">
                        <span class="dot" style="background:${h.color}"></span>
                        <div>
                          <div style="font-weight:500;">${escapeHtml(h.name)}</div>
                          <div class="muted">${escapeHtml(h.category)} • ${h.target}/wk goal</div>
                        </div>
                      </div>
                    </td>
                    ${week.map((d) => {
                      const on = !!h.log[d];
                      return `<td class="center"><button type="button" data-habit-cell="${h.id}" data-date="${d}" class="habit-cell-btn" style="${on ? `background:${h.color};border-color:${h.color};` : ''}">${on ? checkSvg(15) : ''}</button></td>`;
                    }).join('')}
                    <td class="center">
                      <div class="tabular" style="font-size:12px;font-weight:500;">${doneWk}/${h.target}</div>
                      <div class="progress-track" style="width:52px;margin:4px auto 0;"><div class="progress-fill" style="width:${pct}%;background:${h.color}"></div></div>
                    </td>
                    <td class="center tabular" style="white-space:nowrap;">
                      <div style="font-size:12px;font-weight:600;">${streak > 0 ? `🔥 ${streak}d` : '0d'}</div>
                      <div class="muted">Best ${best}d</div>
                    </td>
                    <td class="center"><button type="button" data-delete-habit="${h.id}" class="ghost-icon" aria-label="Delete habit">${closeSvg(15)}</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </section>

        <section class="card section-pad">
          <div class="section-head">
            <h3>28-Day Consistency</h3>
            <span class="muted">Click any day to jump to its Day Plan</span>
          </div>
          <div class="heatmap-grid">
            ${last28.map((d) => {
              const total = state.habits.length || 1;
              const done = state.habits.filter((h) => h.log[d]).length;
              const ratio = state.habits.length ? done / total : 0;
              const alpha = ratio === 0 ? 0 : ratio < 0.34 ? 28 : ratio < 0.67 ? 58 : ratio < 1 ? 80 : 100;
              const bg = alpha === 0 ? 'var(--background)' : `color-mix(in srgb, var(--success) ${alpha}%, transparent)`;
              return `<button type="button" data-jump-date="${d}" title="${fmtShortDate(d)}: ${done}/${state.habits.length} habits" class="heatmap-cell" style="background:${bg};border-color:${d === TODAY ? 'var(--primary)' : 'var(--border)'};color:${alpha >= 80 ? 'var(--background)' : 'var(--foreground)'};">${fromKey(d).getDate()}</button>`;
            }).join('')}
          </div>
        </section>
      </div>
    `;

    container.querySelector('#addHabitBtn').onclick = () => {
      openModal(`
        <div class="section-head">
          <h3>Create New Habit</h3>
          <button type="button" id="closeModalBtn" class="ghost-icon">${closeSvg(16)}</button>
        </div>
        <form id="habitForm" class="stack-sm">
          <div>
            <label class="field-label">Habit Name</label>
            <input id="habName" type="text" required placeholder="e.g. Meditate 10 minutes" class="input-base full-w" />
          </div>
          <div class="form-row-2">
            <div>
              <label class="field-label">Category</label>
              <input id="habCat" type="text" value="Health" class="input-base full-w" />
            </div>
            <div>
              <label class="field-label">Target Days / Week</label>
              <select id="habTarget" class="input-base full-w">
                ${[7, 6, 5, 4, 3, 2, 1].map((n) => `<option value="${n}">${n} days / week</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="modal-footer">
            <span></span>
            <div class="btn-group">
              <button type="button" id="cancelHabBtn" class="subtle-btn">Cancel</button>
              <button type="submit" class="primary-btn">Create Habit</button>
            </div>
          </div>
        </form>
      `, (card) => {
        card.querySelector('#habName').focus();
        card.querySelector('#closeModalBtn').onclick = closeModal;
        card.querySelector('#cancelHabBtn').onclick = closeModal;
        card.querySelector('#habitForm').onsubmit = (e) => {
          e.preventDefault();
          const name = card.querySelector('#habName').value.trim();
          if (!name) return;
          const category = card.querySelector('#habCat').value.trim() || 'General';
          const target = Number(card.querySelector('#habTarget').value);
          state.habits.push({ id: uid(), name, category, target, color: HABIT_COLORS[state.habits.length % HABIT_COLORS.length], log: {} });
          saveState(); closeModal(); render(); showToast('Habit created');
        };
      });
    };

    container.querySelectorAll('[data-habit-cell]').forEach((btn) => {
      btn.onclick = () => {
        const h = state.habits.find((x) => x.id === btn.dataset.habitCell);
        if (h) { h.log[btn.dataset.date] = !h.log[btn.dataset.date]; saveState(); render(); }
      };
    });
    container.querySelectorAll('[data-delete-habit]').forEach((btn) => {
      btn.onclick = () => {
        state.habits = state.habits.filter((x) => x.id !== btn.dataset.deleteHabit);
        saveState(); render(); showToast('Habit removed');
      };
    });
    container.querySelectorAll('[data-jump-date]').forEach((btn) => {
      btn.onclick = () => { selectedDate = btn.dataset.jumpDate; activeTab = 'day'; render(); };
    });
  }

  function renderCalendar(container) {
    const year = calendarMonth.getFullYear(), month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthLabel = firstDay.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    const cells = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(toKey(new Date(year, month, d)));

    const selTasks = state.tasks.filter((t) => t.date === selectedDate);
    const selBlocks = state.blocks.filter((b) => b.date === selectedDate).sort((a, b) => a.start - b.start);
    const selHabits = state.habits.filter((h) => h.log[selectedDate]).length;

    container.innerHTML = `
      <div class="cal-layout">
        <section class="card section-pad">
          <div class="section-head">
            <h2>${monthLabel}</h2>
            <div class="btn-group">
              <button type="button" id="prevMonthBtn" class="subtle-btn">Prev</button>
              <button type="button" id="nextMonthBtn" class="subtle-btn">Next</button>
            </div>
          </div>
          <div class="cal-weekdays">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<div>${d}</div>`).join('')}</div>
          <div class="cal-days">
            ${cells.map((k) => {
              if (!k) return '<div></div>';
              const isToday = k === TODAY, isSel = k === selectedDate;
              const tCount = state.tasks.filter((t) => t.date === k).length;
              const bCount = state.blocks.filter((b) => b.date === k).length;
              const hDone = state.habits.filter((h) => h.log[k]).length;
              return `
                <button type="button" data-cal-day="${k}" class="cal-day ${isSel ? 'selected' : ''}" style="${isToday && !isSel ? 'border-color:var(--primary);' : ''}">
                  <span class="tabular" style="font-size:12px;font-weight:${isToday ? '700' : '500'};color:${isToday ? 'var(--primary)' : 'inherit'};">${fromKey(k).getDate()}</span>
                  <span class="cal-dots">
                    ${tCount ? `<span class="dot" style="background:var(--chart-1)"></span>` : ''}
                    ${bCount ? `<span class="dot" style="background:var(--chart-2)"></span>` : ''}
                    ${hDone ? `<span class="dot" style="background:var(--chart-3)"></span>` : ''}
                  </span>
                </button>
              `;
            }).join('')}
          </div>
          <div class="legend" style="border-bottom:none;border-top:1px solid var(--border);padding-top:10px;padding-bottom:0;">
            <span class="legend-item"><span class="dot" style="background:var(--chart-1)"></span>Tasks</span>
            <span class="legend-item"><span class="dot" style="background:var(--chart-2)"></span>Time Blocks</span>
            <span class="legend-item"><span class="dot" style="background:var(--chart-3)"></span>Habits Done</span>
          </div>
        </section>

        <aside class="card section-pad">
          <div>
            <h3 style="margin:0;font-size:14px;">${fmtFullDate(selectedDate)}</h3>
            <p class="muted tabular" style="margin-top:2px;">${selTasks.length} tasks • ${selBlocks.length} blocks • ${selHabits}/${state.habits.length} habits</p>
          </div>
          <button type="button" id="openDayPlanBtn" class="primary-btn full-w">Open in Day Plan</button>
          <div class="stack-sm">
            <h4 class="snap-head">Scheduled Blocks</h4>
            ${selBlocks.length === 0 ? `<p class="muted">No blocks scheduled.</p>` : selBlocks.map((b) => `
              <div class="cal-snapshot-block">
                <div class="${b.done ? 'done-text' : ''}" style="font-weight:500;">${escapeHtml(b.title)}</div>
                <div class="muted tabular">${fmtTimeRange(b.start, b.duration)}</div>
              </div>
            `).join('')}
          </div>
          <div class="stack-sm">
            <h4 class="snap-head">Tasks</h4>
            ${selTasks.length === 0 ? `<p class="muted">No tasks added.</p>` : selTasks.map((t) => `
              <div style="display:flex;align-items:center;gap:8px;font-size:12.5px;">
                <span class="dot" style="background:${t.done ? 'var(--success)' : 'var(--primary)'}"></span>
                <span class="${t.done ? 'done-text' : ''}">${escapeHtml(t.text)}</span>
              </div>
            `).join('')}
          </div>
        </aside>
      </div>
    `;

    container.querySelector('#prevMonthBtn').onclick = () => { calendarMonth = new Date(year, month - 1, 1); render(); };
    container.querySelector('#nextMonthBtn').onclick = () => { calendarMonth = new Date(year, month + 1, 1); render(); };
    container.querySelectorAll('[data-cal-day]').forEach((btn) => { btn.onclick = () => { selectedDate = btn.dataset.calDay; render(); }; });
    container.querySelector('#openDayPlanBtn').onclick = () => { activeTab = 'day'; render(); };
  }

  function renderInsights(container) {
    const week = weekDaysFrom(selectedDate);
    const weekTasks = state.tasks.filter((t) => week.includes(t.date));
    const weekTasksDone = weekTasks.filter((t) => t.done).length;
    const weekHrs = state.blocks.filter((b) => week.includes(b.date)).reduce((a, b) => a + Number(b.duration || 0), 0);
    const bestStreak = state.habits.reduce((mx, h) => Math.max(mx, computeHabitStreak(h, TODAY)), 0);
    const habDone = state.habits.reduce((a, h) => a + week.filter((d) => h.log[d]).length, 0);
    const habGoal = state.habits.reduce((a, h) => a + (h.target || 7), 0);
    const habRate = habGoal ? Math.min(100, Math.round((habDone / habGoal) * 100)) : 0;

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
          <div class="card metric-card">
            <div class="muted">Tasks Done (Week)</div>
            <div class="metric-val">${weekTasksDone}<span> / ${weekTasks.length}</span></div>
          </div>
          <div class="card metric-card">
            <div class="muted">Habit Rate (Week)</div>
            <div class="metric-val">${habRate}%</div>
          </div>
          <div class="card metric-card">
            <div class="muted">Time Blocked</div>
            <div class="metric-val">${weekHrs.toFixed(weekHrs % 1 ? 1 : 0)}h</div>
          </div>
          <div class="card metric-card">
            <div class="muted">Best Active Streak</div>
            <div class="metric-val">🔥 ${bestStreak}d</div>
          </div>
        </div>

        <section class="card section-pad">
          <div class="section-head">
            <div>
              <h2>Weekly Completions</h2>
              <p class="muted">Tasks and habits completed per day</p>
            </div>
            <div class="legend" style="border:none;padding:0;">
              <span class="legend-item"><span class="swatch" style="background:var(--chart-1)"></span>Tasks</span>
              <span class="legend-item"><span class="swatch" style="background:var(--chart-3)"></span>Habits</span>
            </div>
          </div>
          <div class="table-wrap">
            <svg viewBox="0 0 560 190" style="width:100%;min-width:320px;height:auto;" role="img" aria-label="Weekly completions chart">
              ${[0, 0.5, 1].map((f) => `<line x1="28" y1="${150 - f * 120}" x2="540" y2="${150 - f * 120}" stroke="var(--border)" stroke-dasharray="${f === 0 ? '' : '3 3'}" />`).join('')}
              ${counts.map((c, idx) => {
                const x = 52 + idx * 70;
                const tH = (c.tasks / maxVal) * 120;
                const hH = (c.habits / maxVal) * 120;
                return `
                  <g>
                    <rect x="${x}" y="${150 - tH}" width="18" height="${tH}" rx="4" fill="var(--chart-1)" />
                    <rect x="${x + 22}" y="${150 - hH}" width="18" height="${hH}" rx="4" fill="var(--chart-3)" />
                    <text x="${x + 20}" y="172" text-anchor="middle" font-size="12" fill="${c.isToday ? 'var(--foreground)' : 'var(--muted-foreground)'}" font-weight="${c.isToday ? '600' : '400'}">${c.label}</text>
                  </g>
                `;
              }).join('')}
            </svg>
          </div>
        </section>

        <section class="card section-pad">
          <h2>Data & Backup</h2>
          <p class="muted">All entries are saved locally in your browser via localStorage.</p>
          <div class="btn-group" style="flex-wrap:wrap;">
            <button type="button" id="exportBtn" class="subtle-btn">Export JSON</button>
            <label class="subtle-btn" style="cursor:pointer;">Import JSON<input id="importInput" type="file" accept="application/json" class="hidden" /></label>
            <button type="button" id="resetBtn" class="subtle-btn" style="color:var(--error);">Reset Demo Data</button>
          </div>
        </section>
      </div>
    `;

    container.querySelector('#exportBtn').onclick = () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `dayflow-backup-${TODAY}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      showToast('Backup exported');
    };
    container.querySelector('#importInput').onchange = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(reader.result);
          if (Array.isArray(data.tasks) && Array.isArray(data.habits) && Array.isArray(data.blocks)) {
            state = data; saveState(); render(); showToast('Backup imported');
          } else showToast('Invalid backup file');
        } catch { showToast('Could not read JSON'); }
      };
      reader.readAsText(file);
    };
    container.querySelector('#resetBtn').onclick = () => {
      state = seedData(); selectedDate = TODAY; saveState(); render(); showToast('Demo data restored');
    };
  }

  // Global bindings
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.onclick = () => { activeTab = btn.dataset.tab; render(); };
  });
  document.getElementById('prevDateBtn').onclick = () => {
    selectedDate = addDays(selectedDate, -1);
    const dt = fromKey(selectedDate); calendarMonth = new Date(dt.getFullYear(), dt.getMonth(), 1);
    render();
  };
  document.getElementById('nextDateBtn').onclick = () => {
    selectedDate = addDays(selectedDate, 1);
    const dt = fromKey(selectedDate); calendarMonth = new Date(dt.getFullYear(), dt.getMonth(), 1);
    render();
  };
  document.getElementById('todayBtn').onclick = () => {
    selectedDate = TODAY;
    const dt = fromKey(TODAY); calendarMonth = new Date(dt.getFullYear(), dt.getMonth(), 1);
    render();
  };
  document.getElementById('themeToggleBtn').onclick = () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  };

  render();
})();
