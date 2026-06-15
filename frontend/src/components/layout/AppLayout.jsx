import { useState } from 'react';
import { DEFAULT_NAV_ID } from '../../config/navigation';
import { FocusTimer, MetricsPanel } from '../metrics';
import ContentPanel from './ContentPanel';
import Sidebar from './Sidebar';

function ViewportGuard({ children }) {
  return (
    <>
      <div className="hidden h-full lg:flex">{children}</div>

      <div className="flex h-full items-center justify-center bg-theme-bg px-6 lg:hidden">
        <div className="max-w-sm text-center">
          <p className="text-lg font-semibold text-theme-text">Desktop only</p>
          <p className="mt-2 text-sm text-theme-subtext">
            Idea-One is designed for laptop and desktop viewports (1024px and wider).
            Please resize your window or switch to a larger screen.
          </p>
        </div>
      </div>
    </>
  );
}

export default function AppLayout() {
  const [activeId, setActiveId] = useState(DEFAULT_NAV_ID);
  const [timerOpen, setTimerOpen] = useState(false);

  return (
    <ViewportGuard>
      <div className="flex h-full w-full flex-col transition-all duration-300">
        <div className="hidden shrink-0 border-b border-theme-border bg-theme-surface/50 px-6 py-3 lg:block">
          <MetricsPanel compact />
        </div>

        <div className="flex min-h-0 flex-1">
          <Sidebar activeId={activeId} onNavigate={setActiveId} />
          <ContentPanel activeId={activeId} />
        </div>

        <div className="pointer-events-none fixed bottom-6 right-6 z-30 hidden lg:block">
          <div className="pointer-events-auto">
            {timerOpen ? (
              <div className="w-72">
                <button
                  type="button"
                  onClick={() => setTimerOpen(false)}
                  className="mb-2 ml-auto block rounded-lg border border-theme-border bg-theme-surface px-2 py-1 text-xs text-theme-subtext transition-all duration-300 hover:text-theme-text"
                >
                  Minimize
                </button>
                <FocusTimer compact />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setTimerOpen(true)}
                className="rounded-full border border-theme-border bg-theme-surface px-4 py-2.5 text-sm font-medium text-theme-text shadow-theme-lg transition-all duration-300 hover:border-theme-accent"
              >
                Focus Timer
              </button>
            )}
          </div>
        </div>
      </div>
    </ViewportGuard>
  );
}
