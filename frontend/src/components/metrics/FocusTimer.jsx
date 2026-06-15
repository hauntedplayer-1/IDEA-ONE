import { useEffect, useRef, useState } from 'react';
import { useProductivity } from '../../context/ProductivityContext';

const PRESETS = {
  pomodoro: { work: 25 * 60, break: 5 * 60, label: 'Pomodoro' },
  deep:     { work: 50 * 60, break: 10 * 60, label: 'Deep Focus' },
  sprint:   { work: 15 * 60, break: 3 * 60, label: 'Sprint' },
};

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function FocusTimer({ compact = false }) {
  const { recordFocusSession } = useProductivity();
  const [presetKey, setPresetKey] = useState('pomodoro');
  const [phase, setPhase] = useState('work');
  const [secondsLeft, setSecondsLeft] = useState(PRESETS.pomodoro.work);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef(null);

  const preset = PRESETS[presetKey];
  const totalSeconds = phase === 'work' ? preset.work : preset.break;
  const progress = 1 - secondsLeft / totalSeconds;

  const clearTimer = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const resetTimer = (nextPhase = 'work', nextPreset = presetKey) => {
    clearTimer();
    setRunning(false);
    setPhase(nextPhase);
    setSecondsLeft(PRESETS[nextPreset][nextPhase === 'work' ? 'work' : 'break']);
  };

  useEffect(() => {
    clearTimer();
    setSecondsLeft(preset[phase === 'work' ? 'work' : 'break']);
    setRunning(false);
    return clearTimer;
  }, [presetKey]);

  useEffect(() => {
    if (!running) return undefined;

    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearTimer();
          setRunning(false);

          if (phase === 'work') {
            recordFocusSession(preset.work / 60);
            setPhase('break');
            return preset.break;
          }

          setPhase('work');
          return preset.work;
        }
        return prev - 1;
      });
    }, 1000);

    return clearTimer;
  }, [running, phase, preset, recordFocusSession]);

  const shellClass = compact
    ? 'rounded-xl border border-theme-border bg-theme-surface/70 p-4'
    : 'rounded-2xl border border-theme-border bg-theme-surface/60 p-6 shadow-theme-lg';

  return (
    <section className={`${shellClass} transition-all duration-300`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-theme-subtext">
            Focus Timer
          </p>
          <p className="text-sm text-theme-text">{preset.label}</p>
        </div>

        <select
          value={presetKey}
          onChange={(e) => resetTimer('work', e.target.value)}
          disabled={running}
          className="rounded-lg border border-theme-border bg-theme-bg px-2 py-1 text-xs text-theme-subtext transition-all duration-300 focus:border-theme-accent focus:outline-none"
        >
          {Object.entries(PRESETS).map(([key, item]) => (
            <option key={key} value={key}>{item.label}</option>
          ))}
        </select>
      </div>

      <div className="relative mx-auto my-5 flex h-36 w-36 items-center justify-center">
        <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="52" fill="none" stroke="var(--theme-border)" strokeWidth="8" />
          <circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke="var(--theme-accent)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${2 * Math.PI * 52}`}
            strokeDashoffset={`${2 * Math.PI * 52 * (1 - progress)}`}
            className="transition-all duration-1000"
          />
        </svg>
        <div className="text-center">
          <p className="text-3xl font-semibold tabular-nums text-theme-text">
            {formatTime(secondsLeft)}
          </p>
          <p className="mt-1 text-xs uppercase tracking-wider text-theme-subtext">
            {phase === 'work' ? 'Focus' : 'Break'}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setRunning((prev) => !prev)}
          className="rounded-lg bg-theme-accent px-4 py-2 text-sm font-medium text-theme-accent-fg shadow-theme-glow transition-all duration-300 hover:opacity-90"
        >
          {running ? 'Pause' : 'Start'}
        </button>
        <button
          type="button"
          onClick={() => resetTimer('work')}
          className="rounded-lg border border-theme-border px-4 py-2 text-sm text-theme-subtext transition-all duration-300 hover:border-theme-accent hover:text-theme-text"
        >
          Reset
        </button>
      </div>
    </section>
  );
}
