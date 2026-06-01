// 状态管理
let currentMode = 'focus';
let timeLeft = 1500; // 默认25分钟
let isRunning = false;
let pomodoroCount = 0;
let timerInterval = null;

// 常量配置
const SESSIONS_BEFORE_LONG_BREAK = 4;

// DOM 元素
const timerDisplay = document.getElementById('timer-display');
const pomodoroDisplay = document.getElementById('pomodoro-display');
const progressText = document.getElementById('progress-text');
const progressFill = document.getElementById('progress-fill');
const startBtn = document.getElementById('start-btn');
const resetBtn = document.getElementById('reset-btn');
const modeTabs = document.querySelectorAll('.mode-tab');

// 模式配置
const modeConfig = {
  focus: { time: 1500, label: '专注', color: '#E74C3C' },
  shortBreak: { time: 300, label: '短休息', color: '#27AE60' },
  longBreak: { time: 900, label: '长休息', color: '#3498DB' }
};

// 初始化
async function init() {
  // 从存储加载番茄计数
  if (window.electronAPI) {
    try {
      pomodoroCount = await window.electronAPI.getStoreData('pomodoroCount') || 0;
    } catch (e) {
      console.log('首次运行');
    }
  }

  // 绑定事件
  modeTabs.forEach(tab => {
    tab.addEventListener('click', () => switchMode(tab.dataset.mode));
  });

  startBtn.addEventListener('click', toggleTimer);
  resetBtn.addEventListener('click', resetTimer);

  updateDisplay();
}

// 切换模式
function switchMode(mode) {
  if (isRunning) {
    stopTimer();
  }

  currentMode = mode;
  timeLeft = modeConfig[mode].time;

  // 更新UI
  document.body.className = `${mode}-mode`;
  modeTabs.forEach(tab => {
    tab.classList.toggle('active', tab.dataset.mode === mode);
  });

  updateDisplay();
}

// 更新显示
function updateDisplay() {
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  timerDisplay.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  updatePomodoroDisplay();
}

// 更新番茄计数和进度显示
function updatePomodoroDisplay() {
  const sessionProgress = pomodoroCount % SESSIONS_BEFORE_LONG_BREAK;
  pomodoroDisplay.textContent = `🍅 × ${pomodoroCount}`;
  progressText.textContent = `${sessionProgress}/${SESSIONS_BEFORE_LONG_BREAK}`;
  progressFill.style.width = `${sessionProgress * 25}%`;
}

// 切换计时器
function toggleTimer() {
  if (isRunning) {
    stopTimer();
  } else {
    startTimer();
  }
}

// 开始计时
function startTimer() {
  isRunning = true;
  startBtn.textContent = '暂停';

  timerInterval = setInterval(() => {
    timeLeft--;

    if (timeLeft <= 0) {
      onTimerComplete();
    } else {
      updateDisplay();
    }
  }, 1000);
}

// 停止计时
function stopTimer() {
  isRunning = false;
  startBtn.textContent = '开始';

  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

// 重置计时
function resetTimer() {
  stopTimer();
  timeLeft = modeConfig[currentMode].time;
  updateDisplay();
}

// 计时完成处理
async function onTimerComplete() {
  stopTimer();

  if (currentMode === 'focus') {
    // 专注模式完成
    pomodoroCount++;

    if (window.electronAPI) {
      await window.electronAPI.setStoreData('pomodoroCount', pomodoroCount);
      await window.electronAPI.setStoreData('totalPomodoros', pomodoroCount);
    }

    updatePomodoroDisplay();

    // 发送通知
    if (window.electronAPI) {
      window.electronAPI.sendNotification('🍅 专注时间结束！', '该休息一下了');
    }

    // 判断是否进入长休息
    if (pomodoroCount % SESSIONS_BEFORE_LONG_BREAK === 0) {
      switchMode('longBreak');
    } else {
      switchMode('shortBreak');
    }
  } else {
    // 休息模式结束
    if (window.electronAPI) {
      window.electronAPI.sendNotification('☕ 休息结束！', '开始新的专注吧');
    }
    switchMode('focus');
  }
}

// 启动应用
init();