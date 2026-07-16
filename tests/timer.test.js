import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  createTimer,
  start,
  pause,
  reset,
  tick,
  formatTime,
  DURATIONS,
} from '../timer.js';

test('创建 25 分钟专注计时器', () => {
  assert.deepEqual(createTimer(), {
    phase: 'focus',
    totalSeconds: DURATIONS.focus,
    remainingSeconds: DURATIONS.focus,
    running: false,
  });
});

test('将秒数格式化为 MM:SS', () => {
  assert.equal(formatTime(1500), '25:00');
  assert.equal(formatTime(65), '01:05');
  assert.equal(formatTime(-1), '00:00');
});

test('启动、暂停与重置保持不可变状态', () => {
  const initial = { ...createTimer(), remainingSeconds: 100 };
  const running = start(initial);
  assert.equal(running.running, true);
  assert.equal(pause(running).running, false);
  assert.equal(reset(running).remainingSeconds, DURATIONS.focus);
  assert.equal(reset(running).running, false);
  assert.equal(initial.running, false);
});

test('运行时每次递减一秒，暂停时不变', () => {
  const running = { ...createTimer(), running: true, remainingSeconds: 12 };
  assert.equal(tick(running).state.remainingSeconds, 11);
  assert.deepEqual(tick(pause(running)).state, pause(running));
});

test('专注结束后进入休息并报告完成', () => {
  const result = tick({ ...createTimer(), running: true, remainingSeconds: 1 });
  assert.equal(result.state.phase, 'break');
  assert.equal(result.state.remainingSeconds, DURATIONS.break);
  assert.equal(result.state.running, true);
  assert.equal(result.completedFocus, true);
  assert.equal(result.phaseChanged, true);
});

test('休息结束后返回专注且不报告专注完成', () => {
  const result = tick({
    phase: 'break',
    totalSeconds: DURATIONS.break,
    remainingSeconds: 1,
    running: true,
  });
  assert.equal(result.state.phase, 'focus');
  assert.equal(result.state.remainingSeconds, DURATIONS.focus);
  assert.equal(result.completedFocus, false);
});

test('页面包含计时器核心控件和状态播报', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const requiredIds = [
    'timer-display',
    'progress-ring',
    'start-button',
    'pause-button',
    'reset-button',
    'focus-count',
    'status-message',
  ];

  for (const id of requiredIds) {
    assert.match(html, new RegExp(`id=["']${id}["']`));
  }

  assert.match(html, /aria-live=["']polite["']/);
  assert.match(
    html,
    /<script[^>]+type=["']module["'][^>]+src=["']\.\/app\.js["']/,
  );
});

test('样式包含主题令牌和无障碍响应规则', async () => {
  const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(css, /--color-primary:/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /@media\s*\(max-width:/);
});
