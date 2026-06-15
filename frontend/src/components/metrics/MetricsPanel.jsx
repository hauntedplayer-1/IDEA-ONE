import { useProductivity } from '../../context/ProductivityContext';

function MetricCard({ label, value, sub, accent }) {
  return (
    <div className="rounded-xl border border-theme-border bg-theme-surface/50 p-4 transition-all duration-300">
      <p className="text-xs font-medium uppercase tracking-wider text-theme-subtext">{label}</p>
      <p className={`mt-2 text-2xl font-semibold tabular-nums ${accent ? 'text-theme-accent' : 'text-theme-text'}`}>
        {value}
      </p>
      {sub && <p className="mt-1 text-xs text-theme-subtext">{sub}</p>}
    </div>
  );
}

export default function MetricsPanel({ compact = false }) {
  const { metrics, loading, syncing, offline, refreshTaskCounts } = useProductivity();

  if (loading) {
    return (
      <div className={`animate-pulse rounded-xl border border-theme-border bg-theme-surface/40 ${compact ? 'p-3' : 'p-6'}`}>
        <div className="h-4 w-32 rounded bg-theme-muted/30" />
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 rounded-lg bg-theme-muted/20" />
          ))}
        </div>
      </div>
    );
  }

  const gridClass = compact
    ? 'grid grid-cols-2 gap-2 sm:grid-cols-4'
    : 'grid grid-cols-2 gap-3 lg:grid-cols-4';

  return (
    <section className={`transition-all duration-300 ${compact ? '' : 'space-y-4'}`}>
      <div className={`flex items-center justify-between gap-3 ${compact ? 'mb-2' : 'mb-1'}`}>
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-theme-subtext">
            Productivity Metrics
          </p>
          {!compact && (
            <p className="text-sm text-theme-text">Today&apos;s progress across your study tools</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {offline && (
            <span className="rounded-full border border-theme-border px-2 py-0.5 text-[10px] text-theme-subtext">
              Offline cache
            </span>
          )}
          <button
            type="button"
            onClick={refreshTaskCounts}
            disabled={syncing}
            className="rounded-lg border border-theme-border px-2.5 py-1 text-xs text-theme-subtext transition-all duration-300 hover:border-theme-accent hover:text-theme-text disabled:opacity-50"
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
        />
        <MetricCard
          label="Kanban Done"
          value={metrics.kanbanCompleted}
          sub="Completed cards"
        />
        <MetricCard
          label="Eisenhower Done"
          value={metrics.eisenhowerCompleted}
          sub="Matrix completions"
        />
        <MetricCard
          label="Streak"
          value={`${metrics.streakDays}d`}
          sub={`${metrics.totalCompleted} total tasks`}
        />
      </div>
    </section>
  );
}
