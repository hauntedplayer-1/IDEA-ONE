import { useProductivity } from '../../context/ProductivityContext';
import { useTheme } from '../../context/ThemeContext';

function MetricCard({ label, value, sub, accent, isStudio }) {
  const cardStyle = isStudio
    ? {
        background: '#261f1c',
        border: '1px solid rgba(226, 160, 78, 0.14)',
        boxShadow: '0 2px 16px rgba(0,0,0,0.35)',
      }
    : {
        background: 'rgba(0, 0, 0, 0.25)',
        backdropFilter: 'blur(16px) saturate(180%)',
        WebkitBackdropFilter: 'blur(16px) saturate(180%)',
        border: '1px solid rgba(255, 255, 255, 0.15)',
      };

  return (
    <div
      className="rounded-2xl p-4 transition-all duration-vibe"
      style={cardStyle}
    >
      <p className="text-xs font-medium uppercase tracking-wider text-vibe-neon-cyan/70">{label}</p>
      <p className={`mt-2 text-2xl font-semibold tabular-nums ${accent ? 'arcade-metric-accent arcade-neon-breathe text-vibe-neon-pink' : 'text-vibe-text'}`}>
        {value}
      </p>
      {sub && <p className="mt-1 text-xs text-vibe-neon-cyan/70">{sub}</p>}
    </div>
  );
}

export default function MetricsPanel({ compact = false }) {
  const { metrics, loading, syncing, offline, refreshTaskCounts } = useProductivity();
  const { themeClass } = useTheme();
  const isStudio = themeClass === 'theme-studio';

  if (loading) {
    return (
      <div
        className={`animate-pulse rounded-2xl ${compact ? 'p-3' : 'p-6'}`}
        style={isStudio
          ? { background: '#261f1c', border: '1px solid rgba(226,160,78,0.12)' }
          : { background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', border: '1px solid rgba(255,102,170,0.10)' }
        }
      >
        <div className="h-4 w-32 rounded bg-vibe-border-solid" />
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 rounded-lg bg-vibe-border-solid" />
          ))}
        </div>
      </div>
    );
  }

  const gridClass = compact
    ? 'grid grid-cols-2 gap-2 sm:grid-cols-4'
    : 'grid grid-cols-2 gap-3 lg:grid-cols-4';

  return (
    <section className={`transition-all duration-vibe ${compact ? '' : 'space-y-4'}`}>
      <div className={`flex items-center justify-between gap-3 ${compact ? 'mb-2' : 'mb-1'}`}>
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-vibe-neon-cyan/70">
            Productivity Metrics
          </p>
          {!compact && (
            <p className="text-sm text-vibe-text">Today&apos;s progress across your study tools</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {offline && (
            <span className="arcade-badge-success rounded-full px-2 py-0.5 text-[10px]">
              Offline cache
            </span>
          )}
          <button
            type="button"
            onClick={refreshTaskCounts}
            disabled={syncing}
            className="arcade-capsule arcade-capsule-ghost px-3 py-1 text-xs transition-all duration-vibe disabled:opacity-50"
          >
            {syncing ? 'Syncing…' : 'Sync'}
          </button>
        </div>
      </div>

      <div className={gridClass}>
        <MetricCard
          label="Focus Minutes"
          value={metrics.focusMinutes}
          sub={`${metrics.sessionsCount} session${metrics.sessionsCount === 1 ? '' : 's'}`}
          accent
          isStudio={isStudio}
        />
        <MetricCard
          label="Kanban Done"
          value={metrics.kanbanCompleted}
          sub="Completed cards"
          isStudio={isStudio}
        />
        <MetricCard
          label="Eisenhower Done"
          value={metrics.eisenhowerCompleted}
          sub="Matrix completions"
          isStudio={isStudio}
        />
        <MetricCard
          label="Streak"
          value={`${metrics.streakDays}d`}
          sub={`${metrics.totalCompleted} total tasks`}
          isStudio={isStudio}
        />
      </div>
    </section>
  );
}
