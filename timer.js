export const DURATIONS = Object.freeze({
  focus: 25 * 60,
  break: 5 * 60,
});

export function createTimer(phase = 'focus') {
  const totalSeconds = DURATIONS[phase];
  return {
    phase,
    totalSeconds,
    remainingSeconds: totalSeconds,
    running: false,
  };
}

export const start = (state) => ({ ...state, running: true });

export const pause = (state) => ({ ...state, running: false });

export const reset = (state) => createTimer(state.phase);

export function tick(state) {
  if (!state.running) {
    return { state, completedFocus: false, phaseChanged: false };
  }

  if (state.remainingSeconds > 1) {
    return {
      state: { ...state, remainingSeconds: state.remainingSeconds - 1 },
      completedFocus: false,
      phaseChanged: false,
    };
  }

  const completedFocus = state.phase === 'focus';
  const nextPhase = completedFocus ? 'break' : 'focus';
  return {
    state: { ...createTimer(nextPhase), running: true },
    completedFocus,
    phaseChanged: true,
  };
}

export function formatTime(seconds) {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const remainder = safeSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}
