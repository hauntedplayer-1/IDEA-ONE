import NumberFlow from '@number-flow/react';
import { useReducedMotion } from 'motion/react';
import Icon from '../layout/Icon';
import { PRESETS } from './useFocusTimer';

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return [minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
}

export default function FocusTimer({ timer }) {
  const { presetKey, phase, secondsLeft, running, completedPhase, progress, reset, toggle } = timer;
  const reduced=useReducedMotion();
  const phaseLabel = phase === 'work' ? 'Focus' : 'Break';

  return (
    <section className={`paper-card timer-card enter-item ${completedPhase ? 'timer-complete' : ''}`} aria-labelledby="focus-title">
      <div className="timer-header">
        <div>
          <p className="eyebrow">The quiet hour</p>
          <h2 id="focus-title">Focus timer</h2>
        </div>
        <label>
          <span className="sr-only">Timer preset</span>
          <select className="field timer-select" value={presetKey} onChange={(event) => reset(event.target.value)} disabled={running}>
            {Object.entries(PRESETS).map(([key, item]) => <option key={key} value={key}>{item.label}</option>)}
          </select>
        </label>
      </div>

      <div className={`timer-face ${running ? 'timer-active' : ''}`}>
        <svg viewBox="0 0 120 120" className="timer-ring" aria-hidden="true">
          <circle cx="60" cy="60" r="55" className="timer-track" />
          {progress > 0 && (
            <circle cx="60" cy="60" r="55" pathLength="100" className="timer-progress"
              strokeDasharray="100" strokeDashoffset={100 * (1 - progress)} />
          )}
        </svg>
        <div>
          <p className="timer-digits" role="timer" aria-label={`${phaseLabel} time remaining`}>{reduced ? formatTime(secondsLeft) : <><NumberFlow value={Math.floor(secondsLeft/60)} format={{minimumIntegerDigits:2}}/>:<NumberFlow value={secondsLeft%60} format={{minimumIntegerDigits:2}}/></>}</p>
          <p className="eyebrow timer-phase"><span />{phaseLabel}{running ? ' in progress' : ' session'}</p>
        </div>
      </div>

      <div className="timer-controls">
        <button type="button" onClick={toggle} className="btn btn-primary">
          <Icon name={running ? 'pause' : 'play'} size={16} />
          {running ? 'Pause' : progress > 0 ? 'Resume' : `Start ${phaseLabel.toLowerCase()}`}
        </button>
        <button type="button" onClick={() => reset()} className="btn btn-ghost" aria-label="Reset timer">
          <Icon name="repeat" size={17} /> Reset
        </button>
      </div>
      <p className="timer-message" role="status">
        {completedPhase === 'work' ? 'Focus session complete. Take a breath.' :
          completedPhase === 'break' ? 'Break complete. Ready when you are.' : 'Set aside a few minutes for one thing.'}
      </p>
    </section>
  );
}
