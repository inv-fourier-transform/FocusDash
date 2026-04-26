let currentUserName = "friend";

// POMODORO STATE
let pomodoroInterval = null;
let pomodoroTimeLeft = 20 * 60; // 20 minutes
let isPomodoroRunning = false;

// TO-DO STATE
let todoList = [];

document.addEventListener("DOMContentLoaded", initDashboard);

async function ensureResetConsistency() {
  const today = new Date().toISOString().slice(0,10);
  const { lastResetDate } = await chrome.storage.local.get('lastResetDate');
  if (lastResetDate !== today) {
    await chrome.storage.local.set({ dailyFocus: null, lastResetDate: today });
  }
}

async function initDashboard() {
  await ensureResetConsistency();
  
  chrome.storage.local.get(["userName", "wallpaper", "dailyFocus", "focusModeEnabled", "todos"], (data) => {
    if (data.userName) currentUserName = data.userName;
    renderClock();
    updateWallpaper(data.wallpaper);
    renderFocus(data.dailyFocus);
    
    // Focus Mode Toggle
    const mainFocusToggle = document.getElementById("main-focus-mode-toggle");
    if (mainFocusToggle) {
      mainFocusToggle.checked = data.focusModeEnabled || false;
    }

    // Todos
    if (data.todos) {
      todoList = data.todos;
    }
    renderTodos();
  });
  
  renderStats();
  setInterval(renderClock, 1000);
  setupEventListeners();

  // Listen for storage changes to instantly update UI
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' || area === 'session') {
      if (changes.userName) {
        currentUserName = changes.userName.newValue || "friend";
        renderClock(); 
      }
      if (changes.wallpaper) updateWallpaper(changes.wallpaper.newValue);
      if (changes.dailyFocus) renderFocus(changes.dailyFocus.newValue);
      if (changes.dailyStats || changes.weeklyStats) renderStats();
      if (changes.focusModeEnabled) {
        const toggle = document.getElementById("main-focus-mode-toggle");
        if (toggle) toggle.checked = changes.focusModeEnabled.newValue;
      }
      if (changes.todos) {
        todoList = changes.todos.newValue || [];
        renderTodos();
      }
    }
  });
}

function renderClock() {
  const now = new Date();
  const hours = now.getHours().toString().padStart(2, '0');
  const minutes = now.getMinutes().toString().padStart(2, '0');
  document.getElementById("clock").textContent = `${hours}:${minutes}`;
  updateGreeting(currentUserName, now.getHours());
}

function updateGreeting(name, hours) {
  let phase = "night";
  if (hours >= 5 && hours < 12) phase = "morning";
  else if (hours >= 12 && hours < 17) phase = "afternoon";
  else if (hours >= 17 && hours < 21) phase = "evening";

  const displayName = name && name.trim() !== "" ? name : "friend";
  document.getElementById("greeting").textContent = `Good ${phase}, ${displayName}`;
}

function updateWallpaper(wallpaperDataUrl) {
  if (wallpaperDataUrl) {
    document.body.style.backgroundImage = `url("${wallpaperDataUrl}")`;
  } else {
    document.body.style.backgroundImage = "linear-gradient(135deg, #1f1c2c 0%, #928dab 100%)";
  }
}

function renderFocus(focusText) {
  const inputEl = document.getElementById("focus-input");
  const displayBox = document.getElementById("focus-display-box");
  const displayEl = document.getElementById("focus-display");
  
  if (!focusText || focusText.trim() === "") {
    inputEl.style.display = "block";
    inputEl.value = "";
    displayBox.style.display = "none";
    inputEl.focus();
  } else {
    inputEl.style.display = "none";
    displayBox.style.display = "flex";
    displayEl.textContent = focusText;
  }
}

async function renderStats() {
  const today = new Date().toISOString().slice(0, 10);
  const { sessionOnlyMode } = await chrome.storage.local.get('sessionOnlyMode');
  const area = sessionOnlyMode ? chrome.storage.session : chrome.storage.local;
  
  const { dailyStats, weeklyStats } = await area.get(['dailyStats', 'weeklyStats']);
  
  // Top Sites Today
  const listEl = document.getElementById("top-sites-list");
  listEl.innerHTML = "";
  if (dailyStats && dailyStats[today]) {
    const sortedDomains = Object.entries(dailyStats[today])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
      
    if (sortedDomains.length === 0) listEl.innerHTML = "<div class='site-item'>No data yet</div>";
    
    sortedDomains.forEach(([domain, mins]) => {
      listEl.innerHTML += `<div class="site-item"><span>${domain}</span><span>${mins}m</span></div>`;
    });
  } else {
    listEl.innerHTML = "<div class='site-item'>No data yet</div>";
  }
  
  // Weekly Chart
  const chartEl = document.getElementById("weekly-chart");
  chartEl.innerHTML = "";
  
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0 is Sunday
  const diffToMonday = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); 
  const monday = new Date(now.setDate(diffToMonday));
  
  const weekDates = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    weekDates.push(d.toISOString().slice(0, 10));
  }
  
  let maxMins = 1;
  const dayMins = weekDates.map(date => {
    if (!weeklyStats || !weeklyStats[date]) return 0;
    const total = Object.values(weeklyStats[date]).reduce((sum, val) => sum + val, 0);
    if (total > maxMins) maxMins = total;
    return total;
  });
  
  dayMins.forEach(mins => {
    let pct = (mins / maxMins) * 100;
    chartEl.innerHTML += `<div class="chart-bar" style="height: ${Math.max(2, pct)}%"></div>`;
  });
}

function setupEventListeners() {
  const inputEl = document.getElementById("focus-input");
  const changeBtn = document.getElementById("focus-change-btn");
  const gearIcon = document.getElementById("settings-icon");
  const modal = document.getElementById("settings-modal");
  const closeModalBtn = document.getElementById("close-settings-btn");
  
  const saveFocus = () => {
    const text = inputEl.value.trim();
    if (text) {
      chrome.storage.local.set({ dailyFocus: text });
    }
  };

  inputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      saveFocus();
    }
  });

  inputEl.addEventListener("blur", saveFocus);

  changeBtn.addEventListener("click", () => {
    chrome.storage.local.set({ dailyFocus: null });
  });

  gearIcon.addEventListener("click", () => {
    modal.style.display = "flex";
    gearIcon.style.opacity = "0";
  });
  
  closeModalBtn.addEventListener("click", () => {
    modal.style.display = "none";
    gearIcon.style.opacity = "0.6";
  });

  // MAIN UI FOCUS TOGGLE
  const mainFocusToggle = document.getElementById("main-focus-mode-toggle");
  if (mainFocusToggle) {
    mainFocusToggle.addEventListener("change", (e) => {
      chrome.storage.local.set({ focusModeEnabled: e.target.checked });
    });
  }

  // TOP SITES COLLAPSE
  const topSitesToggleBtn = document.getElementById("top-sites-toggle-btn");
  const topSitesCollapse = document.getElementById("top-sites-collapse");
  if (topSitesToggleBtn) {
    topSitesToggleBtn.addEventListener("click", () => {
      if (topSitesCollapse.style.display === "none") {
        topSitesCollapse.style.display = "block";
        topSitesToggleBtn.textContent = "Hide Top Sites ▲";
      } else {
        topSitesCollapse.style.display = "none";
        topSitesToggleBtn.textContent = "Show Top Sites ▼";
      }
    });
  }

  // POMODORO CONTROLS
  document.getElementById("pomodoro-start").addEventListener("click", togglePomodoro);
  document.getElementById("pomodoro-reset").addEventListener("click", resetPomodoro);

  // TO-DO CONTROLS
  const addTodoBtn = document.getElementById("add-todo-btn");
  const todoInput = document.getElementById("todo-input");
  
  if (addTodoBtn) {
    addTodoBtn.addEventListener("click", addTodo);
  }
  if (todoInput) {
    todoInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") addTodo();
    });
  }
}

// --- POMODORO LOGIC ---
function updatePomodoroDisplay() {
  const display = document.getElementById("pomodoro-display");
  if (!display) return;
  const m = Math.floor(pomodoroTimeLeft / 60).toString().padStart(2, '0');
  const s = (pomodoroTimeLeft % 60).toString().padStart(2, '0');
  display.textContent = `${m}:${s}`;
}

function togglePomodoro() {
  const startBtn = document.getElementById("pomodoro-start");
  if (!startBtn) return;
  
  if (isPomodoroRunning) {
    clearInterval(pomodoroInterval);
    isPomodoroRunning = false;
    startBtn.textContent = "Start";
  } else {
    isPomodoroRunning = true;
    startBtn.textContent = "Pause";
    if (pomodoroTimeLeft === 0) pomodoroTimeLeft = 20 * 60;
    pomodoroInterval = setInterval(() => {
      pomodoroTimeLeft--;
      updatePomodoroDisplay();
      if (pomodoroTimeLeft <= 0) {
        clearInterval(pomodoroInterval);
        isPomodoroRunning = false;
        startBtn.textContent = "Start";
        playBeeps();
      }
    }, 1000);
  }
}

function resetPomodoro() {
  clearInterval(pomodoroInterval);
  isPomodoroRunning = false;
  pomodoroTimeLeft = 20 * 60;
  updatePomodoroDisplay();
  const startBtn = document.getElementById("pomodoro-start");
  if (startBtn) startBtn.textContent = "Start";
}

function playBeeps() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  
  function beep(startTime) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, startTime);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(1, startTime + 0.05);
    gain.gain.linearRampToValueAtTime(0, startTime + 0.2);
    
    osc.start(startTime);
    osc.stop(startTime + 0.2);
  }

  const now = ctx.currentTime;
  beep(now);
  beep(now + 0.4);
  beep(now + 0.8);
}

// --- TO-DO LOGIC ---
function renderTodos() {
  const ul = document.getElementById("todo-list");
  if (!ul) return;
  ul.innerHTML = "";
  
  todoList.forEach((todo, idx) => {
    const li = document.createElement("li");
    li.className = `todo-item ${todo.completed ? 'completed' : ''}`;
    
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.className = "todo-checkbox";
    cb.checked = todo.completed;
    cb.addEventListener("change", () => toggleTodo(idx));
    
    const span = document.createElement("span");
    span.className = "task-text";
    span.textContent = todo.text;
    
    const delBtn = document.createElement("button");
    delBtn.className = "delete-todo-btn";
    delBtn.innerHTML = "×";
    delBtn.addEventListener("click", () => deleteTodo(idx));
    
    li.appendChild(cb);
    li.appendChild(span);
    li.appendChild(delBtn);
    ul.appendChild(li);
  });
}

function addTodo() {
  const input = document.getElementById("todo-input");
  const text = input.value.trim();
  if (!text) return;
  
  todoList.push({ text, completed: false });
  input.value = "";
  saveTodos();
}

function toggleTodo(idx) {
  todoList[idx].completed = !todoList[idx].completed;
  saveTodos();
}

function deleteTodo(idx) {
  todoList.splice(idx, 1);
  saveTodos();
}

function saveTodos() {
  chrome.storage.local.set({ todos: todoList });
}
