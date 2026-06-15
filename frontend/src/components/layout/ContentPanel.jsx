import { Suspense, lazy, useEffect } from 'react';
import { NAV_ITEMS } from '../../config/navigation';
import { useProductivity } from '../../context/ProductivityContext';
import { FocusTimer, MetricsPanel } from '../metrics';
import { Spinner } from '../tools/ui';

const KanbanBoard = lazy(() => import('../tools/KanbanBoard'));
const TimeBlocker = lazy(() => import('../tools/TimeBlocker'));
const EisenhowerMatrix = lazy(() => import('../tools/EisenhowerMatrix'));
const DiaryEditor = lazy(() => import('../tools/DiaryEditor'));
const PdfSpace = lazy(() => import('../tools/PdfSpace'));

const TOOL_MAP = {
  kanban: KanbanBoard,
  timelines: TimeBlocker,
  eisenhower: EisenhowerMatrix,
  diary: DiaryEditor,
  'pdf-space': PdfSpace,
};

function DashboardView() {
  const { refreshTaskCounts } = useProductivity();

  useEffect(() => {
    refreshTaskCounts();
  }, [refreshTaskCounts]);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-medium uppercase tracking-wider text-theme-subtext">Workspace</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-theme-text">Dashboard</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-theme-subtext">
          Your productivity hub — track focus time, completed tasks, and daily momentum.
        </p>
      </header>

      <MetricsPanel />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="rounded-2xl border border-dashed border-theme-border bg-theme-surface/30 p-8 text-center transition-all duration-300">
          <p className="text-sm text-theme-subtext">
            Use the sidebar to open Kanban, Eisenhower, Diary, and other study tools.
            Metrics sync automatically when you complete tasks or focus sessions.
          </p>
        </div>
        <FocusTimer />
      </div>
    </div>
  );
}

function PlaceholderView({ activeItem }) {
  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-theme-border pb-6">
        <p className="text-xs font-medium uppercase tracking-wider text-theme-subtext">Workspace</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-theme-text">
          {activeItem.label}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-theme-subtext">
          Coming soon in a future phase of the MVP prototype.
        </p>
      </header>

      <div className="flex flex-1 items-center justify-center py-12">
        <div className="w-full max-w-xl rounded-2xl border border-dashed border-theme-border bg-theme-surface/40 p-10 text-center transition-all duration-300">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-theme-accent/15 text-2xl text-theme-accent">
            {activeItem.icon}
          </div>
          <p className="text-lg font-medium text-theme-text">{activeItem.label}</p>
          <p className="mt-2 text-sm text-theme-subtext">This module is on the roadmap.</p>
        </div>
      </div>
    </div>
  );
}

function ToolView({ activeId, activeItem }) {
  const Tool = TOOL_MAP[activeId];

  if (!Tool) {
    return <PlaceholderView activeItem={activeItem} />;
  }

  return (
    <div className="space-y-4">
      <header>
        <p className="text-xs font-medium uppercase tracking-wider text-theme-subtext">Workspace</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-theme-text">
          {activeItem.label}
        </h2>
      </header>
      <Suspense fallback={<Spinner />}>
        <Tool />
      </Suspense>
    </div>
  );
}

function PanelContent({ activeId }) {
  const activeItem = NAV_ITEMS.find((item) => item.id === activeId) ?? NAV_ITEMS[0];

  if (activeId === 'dashboard') {
    return <DashboardView />;
  }

  return <ToolView activeId={activeId} activeItem={activeItem} />;
}

export default function ContentPanel({ activeId }) {
  return (
    <main className="min-w-0 flex-1 overflow-y-auto bg-theme-bg transition-all duration-300">
      <div className="mx-auto max-w-6xl px-8 py-6">
        <PanelContent activeId={activeId} />
      </div>
    </main>
  );
}
