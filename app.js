document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('todo-form');
  const input = document.getElementById('todo-input');
  const dateInput = document.getElementById('todo-date');
  const tabButtons = document.querySelectorAll('.tab');

  const lists = {
    today: document.getElementById('list-today'),
    week: document.getElementById('list-week'),
    done: document.getElementById('list-done'),
  };
  const empties = {
    today: document.getElementById('empty-today'),
    week: document.getElementById('empty-week'),
    done: document.getElementById('empty-done'),
  };
  const counts = {
    today: document.getElementById('count-today'),
    week: document.getElementById('count-week'),
    done: document.getElementById('count-done'),
  };
  const panels = {
    today: document.getElementById('panel-today'),
    week: document.getElementById('panel-week'),
    done: document.getElementById('panel-done'),
  };

  let todos = loadTodos();
  let activeTab = 'today';

  // Set default date
  dateInput.value = toDateString(new Date());

  // --- Utility ---

  function toDateString(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function loadTodos() {
    try {
      const data = JSON.parse(localStorage.getItem('todos'));
      if (Array.isArray(data)) return data;
    } catch (e) {}
    return [];
  }

  function saveTodos() {
    localStorage.setItem('todos', JSON.stringify(todos));
  }

  function categorize(todo) {
    if (todo.completed) return 'done';
    const today = toDateString(new Date());
    if (!todo.date || todo.date <= today) return 'today';
    return 'week';
  }

  function formatDate(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const dateTime = date.getTime();
    if (dateTime === today.getTime()) return '오늘';
    if (dateTime === tomorrow.getTime()) return '내일';
    if (dateTime === yesterday.getTime()) return '어제';

    const month = date.getMonth() + 1;
    const day = date.getDate();
    const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
    return month + '월 ' + day + '일 (' + weekdays[date.getDay()] + ')';
  }

  function isOverdue(dateStr, completed) {
    if (completed || !dateStr) return false;
    return dateStr < toDateString(new Date());
  }

  // --- Tab switching ---

  function switchTab(tab) {
    activeTab = tab;
    tabButtons.forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    Object.entries(panels).forEach(([key, panel]) => {
      panel.classList.toggle('active', key === tab);
    });
  }

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // --- Render ---

  function renderTodos() {
    Object.values(lists).forEach(ul => { ul.innerHTML = ''; });

    const grouped = { today: [], week: [], done: [] };

    todos.forEach((todo, index) => {
      grouped[categorize(todo)].push({ todo: todo, index: index });
    });

    grouped.today.sort((a, b) => (a.todo.date || '').localeCompare(b.todo.date || ''));
    grouped.week.sort((a, b) => (a.todo.date || '').localeCompare(b.todo.date || ''));
    grouped.done.sort((a, b) => (b.todo.date || '').localeCompare(a.todo.date || ''));

    Object.keys(grouped).forEach(cat => {
      var items = grouped[cat];
      counts[cat].textContent = items.length;
      empties[cat].classList.toggle('visible', items.length === 0);
      items.forEach(function(item) {
        lists[cat].appendChild(createTodoElement(item.todo, item.index));
      });
    });
  }

  function createTodoElement(todo, index) {
    const li = document.createElement('li');
    li.className = 'todo-item' + (todo.completed ? ' completed' : '');

    const checkbox = document.createElement('div');
    checkbox.className = 'todo-checkbox';
    checkbox.addEventListener('click', function() { toggleComplete(index); });

    const content = document.createElement('div');
    content.className = 'todo-content';

    const text = document.createElement('div');
    text.className = 'todo-text-content';
    text.textContent = todo.text;

    const dateLabel = document.createElement('div');
    dateLabel.className = 'todo-date-label';
    if (isOverdue(todo.date, todo.completed)) {
      dateLabel.classList.add('overdue');
      dateLabel.textContent = formatDate(todo.date) + ' (지남)';
    } else {
      dateLabel.textContent = formatDate(todo.date);
    }

    content.appendChild(text);
    content.appendChild(dateLabel);

    const actions = document.createElement('div');
    actions.className = 'todo-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn-edit';
    editBtn.innerHTML = '&#9998;';
    editBtn.title = '수정';
    editBtn.addEventListener('click', function() { startEdit(li, index); });

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn-delete';
    deleteBtn.innerHTML = '&#10005;';
    deleteBtn.title = '삭제';
    deleteBtn.addEventListener('click', function() { deleteTodo(index); });

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    li.appendChild(checkbox);
    li.appendChild(content);
    li.appendChild(actions);

    return li;
  }

  // --- Actions ---

  function addTodo(text, date) {
    todos.push({ text: text, date: date, completed: false });
    saveTodos();
    var cat = categorize({ date: date, completed: false });
    switchTab(cat);
    renderTodos();
  }

  function deleteTodo(index) {
    todos.splice(index, 1);
    saveTodos();
    renderTodos();
  }

  function toggleComplete(index) {
    todos[index].completed = !todos[index].completed;
    saveTodos();
    renderTodos();
  }

  function startEdit(li, index) {
    const todo = todos[index];
    const contentEl = li.querySelector('.todo-content');
    const actionsEl = li.querySelector('.todo-actions');

    const editWrap = document.createElement('div');
    editWrap.className = 'todo-content';
    editWrap.style.display = 'flex';
    editWrap.style.flexDirection = 'column';
    editWrap.style.gap = '6px';

    const editInput = document.createElement('input');
    editInput.type = 'text';
    editInput.className = 'todo-edit-input';
    editInput.value = todo.text;

    const editDate = document.createElement('input');
    editDate.type = 'date';
    editDate.className = 'todo-edit-date';
    editDate.value = todo.date || '';

    editWrap.appendChild(editInput);
    editWrap.appendChild(editDate);
    contentEl.replaceWith(editWrap);

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'btn-save';
    saveBtn.innerHTML = '&#10003;';
    saveBtn.title = '저장';

    actionsEl.innerHTML = '';
    actionsEl.appendChild(saveBtn);

    editInput.focus();
    editInput.setSelectionRange(editInput.value.length, editInput.value.length);

    function save() {
      const newText = editInput.value.trim();
      const newDate = editDate.value;
      if (newText && newDate) {
        todos[index].text = newText;
        todos[index].date = newDate;
        saveTodos();
      }
      renderTodos();
    }

    saveBtn.addEventListener('click', save);
    editInput.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') { e.preventDefault(); save(); }
      if (e.key === 'Escape') renderTodos();
    });
    editDate.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') { e.preventDefault(); save(); }
      if (e.key === 'Escape') renderTodos();
    });
  }

  // --- Form submit ---

  form.addEventListener('submit', function(e) {
    e.preventDefault();
    var text = input.value.trim();
    var date = dateInput.value;
    if (!text) return;
    if (!date) date = toDateString(new Date());
    addTodo(text, date);
    input.value = '';
    dateInput.value = toDateString(new Date());
    input.focus();
  });

  // Initial render
  renderTodos();
});
