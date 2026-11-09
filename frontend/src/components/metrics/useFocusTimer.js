import { useEffect, useState } from 'react';
import { useProductivity } from '../../context/ProductivityContext';

export const PRESETS = {
  pomodoro: { work: 25 * 60, break: 5 * 60, label: 'Pomodoro' },
  deep: { work: 50 * 60, break: 10 * 60, label: 'Deep focus' },
  sprint: { work: 15 * 60, break: 3 * 60, label: 'Sprint' },
};

export function useFocusTimer() {
  const { recordFocusSession } = useProductivity();
  const [presetKey, setPresetKey] = useState('pomodoro');
  const [phase, setPhase] = useState('work');
  const [remainingMs, setRemainingMs] = useState(PRESETS.pomodoro.work * 1000);
  const [deadline, setDeadline] = useState(null);
  const [completedPhase, setCompletedPhase] = useState(null);
  const preset = PRESETS[presetKey];
  const running = deadline !== null;

  useEffect(() => {
    if (!deadline) return;
    const tick = setInterval(() => {
      const remaining = Math.max(0, deadline - Date.now());
      if (remaining > 0) {
        setRemainingMs(remaining);
        return;
      }

      clearInterval(tick);
      const nextPhase = phase === 'work' ? 'break' : 'work';
      setDeadline(null);
      setCompletedPhase(phase);
      setPhase(nextPhase);
      setRemainingMs(preset[nextPhase] * 1000);
      if (phase === 'work') recordFocusSession(preset.work / 60);
    }, 200);
    return () => clearInterval(tick);
  }, [deadline, phase, preset, recordFocusSession]);

  const reset = (key = presetKey) => {
    setPresetKey(key);
    setPhase('work');
    setDeadline(null);
    setRemainingMs(PRESETS[key].work * 1000);
    setCompletedPhase(null);
  };

  const toggle = () => {
    if (running) {
      setRemainingMs(Math.max(0, deadline - Date.now()));
      setDeadline(null);
    } else {
      setCompletedPhase(null);
      setDeadline(Date.now() + remainingMs);
    }
  };

  return {
    presetKey, phase, running, completedPhase, reset, toggle,
    secondsLeft: Math.ceil(remainingMs / 1000),
    progress: 1 - remainingMs / (preset[phase] * 1000),
  };
}
