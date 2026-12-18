document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('todo-form');
  const input = document.getElementById('todo-input');
  const prioSelect = document.getElementById('todo-priority');
  const catSelect = document.getElementById('todo-category');
  const listEl = document.getElementById('todo-list');
  const searchEl = document.getElementById('todo-search');
  const summaryEl = document.getElementById('stat-summary');
  const percentEl = document.getElementById('stat-percent');
  const progressFill = document.getElementById('todo-progress-fill');

  let tasks = JSON.parse(localStorage.getItem('taskflow_tasks_v2') || '[]');
  let filter = 'all';

  if (tasks.length === 0) {
    tasks = [
      { id: 1, text: 'Review redesigned SaaS portfolio pages', priority: 'high', category: 'Work', completed: true },
      { id: 2, text: 'Test Scientific Calculator DEG/RAD trigonometry', priority: 'medium', category: 'Design', completed: false },
      { id: 3, text: 'Export PDF Resume from Resume tab', priority: 'low', category: 'Personal', completed: false }
    ];
    save();
  }

  function save() {
    localStorage.setItem('taskflow_tasks_v2', JSON.stringify(tasks));
  }

  function updateStats() {
    const total = tasks.length;
    const done = tasks.filter((t) => t.completed).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    summaryEl.textContent = `${done} of ${total} completed`;
    percentEl.textContent = `(${pct}%)`;
    progressFill.style.width = `${pct}%`;
  }

  function render() {
    const q = searchEl.value.trim().toLowerCase();
    const visible = tasks.filter((t) => {
      const statusOk =
        filter === 'all' ||
        (filter === 'active' && !t.completed) ||
        (filter === 'completed' && t.completed);
      const searchOk = !q || t.text.toLowerCase().includes(q) || t.category.toLowerCase().includes(q);
      return statusOk && searchOk;
    });

    listEl.innerHTML = '';
    if (visible.length === 0) {
      listEl.innerHTML = '<li class="text2" style="padding:18px;text-align:center;">No tasks match this view.</li>';
      updateStats();
      return;
    }

    visible.forEach((task) => {
      const li = document.createElement('li');
      li.className = `todo-item${task.completed ? ' completed' : ''}`;

      const left = document.createElement('div');
      left.className = 'todo-left';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'todo-checkbox';
      cb.checked = task.completed;
      cb.addEventListener('change', () => {
        task.completed = cb.checked;
        save();
        render();
      });

      const textSpan = document.createElement('span');
      textSpan.className = 'todo-text';
      textSpan.textContent = task.text;

      left.appendChild(cb);
      left.appendChild(textSpan);

      const meta = document.createElement('div');
      meta.className = 'todo-meta';

      const catPill = document.createElement('span');
      catPill.className = 'pill';
      catPill.textContent = task.category;

      const prioPill = document.createElement('span');
      prioPill.className = `prio-badge prio-${task.priority}`;
      prioPill.textContent = task.priority;

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'icon-btn';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', () => {
        const updated = prompt('Edit task:', task.text);
        if (updated !== null && updated.trim()) {
          task.text = updated.trim();
          save();
          render();
        }
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => {
        tasks = tasks.filter((t) => t.id !== task.id);
        save();
        render();
      });

      meta.appendChild(catPill);
      meta.appendChild(prioPill);
      meta.appendChild(editBtn);
      meta.appendChild(delBtn);

      li.appendChild(left);
      li.appendChild(meta);
      listEl.appendChild(li);
    });

    updateStats();
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    tasks.unshift({
      id: Date.now(),
      text,
      priority: prioSelect.value,
      category: catSelect.value,
      completed: false
    });
    save();
    input.value = '';
    render();
    if (window.showToast) window.showToast('Task added');
  });

  document.querySelectorAll('#todo-filters .f-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#todo-filters .f-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      filter = btn.dataset.filter;
      render();
    });
  });

  searchEl.addEventListener('input', render);

  document.getElementById('clear-completed-btn').addEventListener('click', () => {
    tasks = tasks.filter((t) => !t.completed);
    save();
    render();
  });

  document.getElementById('clear-all-btn').addEventListener('click', () => {
    if (tasks.length === 0) return;
    tasks = [];
    save();
    render();
  });

  document.getElementById('seed-tasks-btn').addEventListener('click', () => {
    tasks = [
      { id: Date.now() + 1, text: 'Finalize client hero copy & CTA', priority: 'high', category: 'Work', completed: false },
      { id: Date.now() + 2, text: 'Generate brand gradient in Studio', priority: 'medium', category: 'Design', completed: false },
      { id: Date.now() + 3, text: 'Complete 25m Pomodoro focus sprint', priority: 'low', category: 'Learning', completed: true }
    ];
    save();
    render();
  });

  render();
});
