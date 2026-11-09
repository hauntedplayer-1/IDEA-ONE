import { useProductivity } from '../../context/ProductivityContext';
import Icon from '../layout/Icon';

export default function MetricsPanel() {
  const { metrics, loading, syncing, offline, refreshTaskCounts } = useProductivity();
  const cards = [
    { icon: 'timer', label: 'Focus minutes', value: metrics.focusMinutes, detail: `${metrics.sessionsCount} focus sessions`, tone: 'coffee' },
    { icon: 'kanban', label: 'Kanban done', value: metrics.kanbanCompleted, detail: 'Completed cards', tone: 'sage' },
    { icon: 'check', label: 'Matrix done', value: metrics.eisenhowerCompleted, detail: 'Completed priorities', tone: 'sage' },
    { icon: 'flame', label: 'Study streak', value: `${metrics.streakDays}d`, detail: `${metrics.totalCompleted} tasks completed`, tone: 'terra' },
  ];

  return (
    <section aria-labelledby="metrics-title" aria-busy={loading} className="metrics">
      <div className="section-line">
        <h2 className="eyebrow" id="metrics-title">Your progress</h2>
        <div className="flex items-center gap-3">
          {offline && <span className="status-label">Offline · saved progress</span>}
          <button type="button" onClick={refreshTaskCounts} disabled={syncing} className="sync-button">
            <Icon name="repeat" size={16} /> {syncing ? 'Syncing…' : 'Sync'}
          </button>
        </div>
      </div>
      <div className="metric-grid">
        {cards.map(({ icon, label, value, detail, tone }, index) => (
          <article className="paper-card metric-card enter-item" key={label} style={{ '--entry-delay': `${60 + index * 55}ms` }}>
            <div className={`metric-icon tone-${tone}`}><Icon name={icon} size={18} /></div>
            <div>
              <h3>{label}</h3>
              <p className="metric-value" key={value}>{value}</p>
              <p className="metric-detail">{detail}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
