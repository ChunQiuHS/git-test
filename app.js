import {
  createTimer,
  start,
  pause,
  reset,
  tick,
  formatTime,
} from './timer.js';

const getElement = (id) => document.getElementById(id);
const elements = {
  time: getElement('timer-display'),
  caption: getElement('timer-caption'),
  ring: getElement('progress-ring'),
  phase: getElement('phase-label'),
  start: getElement('start-button'),
  pause: getElement('pause-button'),
  reset: getElement('reset-button'),
  count: getElement('focus-count'),
  status: getElement('status-message'),
};

const STORAGE_KEY = 'pomodoro-daily-count';
const RING_CIRCUMFERENCE = 2 * Math.PI * 104;

let timer = createTimer();
let intervalId = null;
let completedCount = loadCompletedCount();

function getLocalDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function loadCompletedCount() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return stored?.date === getLocalDate() && Number.isInteger(stored.count)
      ? Math.max(0, stored.count)
      : 0;
  } catch {
    return 0;
  }
}

function saveCompletedCount() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ date: getLocalDate(), count: completedCount }),
    );
  } catch {
    // 本地存储不可用时，计时功能仍应正常工作。
  }
}

function render() {
  const isFocus = timer.phase === 'focus';
  const progress = timer.remainingSeconds / timer.totalSeconds;
  const formattedTime = formatTime(timer.remainingSeconds);

  elements.time.textContent = formattedTime;
  elements.caption.textContent = isFocus ? '保持专注' : '放松一下';
  elements.phase.textContent = isFocus ? '专注时间' : '休息时间';
  elements.ring.style.strokeDasharray = String(RING_CIRCUMFERENCE);
  elements.ring.style.strokeDashoffset = String(
    RING_CIRCUMFERENCE * (1 - progress),
  );
  elements.start.disabled = timer.running;
  elements.pause.disabled = !timer.running;
  elements.count.textContent = String(completedCount);
  document.body.dataset.phase = timer.phase;
  document.title = `${formattedTime} · ${isFocus ? '专注' : '休息'}`;
}

function syncClock() {
  if (timer.running && intervalId === null) {
    intervalId = window.setInterval(handleTick, 1000);
  }

  if (!timer.running && intervalId !== null) {
    window.clearInterval(intervalId);
    intervalId = null;
  }

  render();
}

function handleTick() {
  const result = tick(timer);
  timer = result.state;

  if (result.completedFocus) {
    completedCount += 1;
    saveCompletedCount();
  }

  if (result.phaseChanged) {
    elements.status.textContent = timer.phase === 'break'
      ? '专注完成，开始休息。'
      : '休息结束，开始专注。';
    playChime();
  }

  syncClock();
}

function playChime() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const audioContext = new AudioContextClass();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.frequency.value = 660;
    gain.gain.setValueAtTime(0.08, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.2);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.2);
  } catch {
    // 提示音是增强体验，失败时不阻断阶段切换。
  }
}

elements.start.addEventListener('click', () => {
  timer = start(timer);
  elements.status.textContent = timer.phase === 'focus' ? '计时已开始。' : '休息已开始。';
  syncClock();
});

elements.pause.addEventListener('click', () => {
  timer = pause(timer);
  elements.status.textContent = '计时已暂停。';
  syncClock();
});

elements.reset.addEventListener('click', () => {
  timer = reset(timer);
  elements.status.textContent = '当前阶段已重置。';
  syncClock();
});

render();
