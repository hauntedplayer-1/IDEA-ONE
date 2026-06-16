import { useState } from 'react';
import { DEFAULT_NAV_ID } from '../../config/navigation';
import { FocusTimer, MetricsPanel } from '../metrics';
import ContentPanel from './ContentPanel';
import Sidebar from './Sidebar';

function ViewportGuard({ children }) {
  return (
    <>
      <div className="hidden h-full lg:flex">{children}</div>

      <div className="relative z-10 flex h-full items-center justify-center px-6 lg:hidden">
        <div className="max-w-sm text-center">
          <p className="text-lg font-semibold text-vibe-text">Desktop only</p>
          <p className="mt-2 text-sm text-vibe-text/60">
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
      <div className="relative z-10 flex h-full w-full flex-col transition-all duration-300">
        <div
          className="hidden shrink-0 border-b px-6 py-3 lg:block"
          style={{
            background: 'rgba(0, 0, 0, 0.22)',
            backdropFilter: 'blur(24px) saturate(180%)',
            WebkitBackdropFilter: 'blur(24px) saturate(180%)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.07)',
          }}
        >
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
                  className="arcade-capsule arcade-capsule-ghost mb-2 ml-auto block px-3 py-1 text-xs text-vibe-text/60 transition-all duration-vibe hover:text-vibe-text"
                >
                  Minimize
                </button>
                <FocusTimer compact />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setTimerOpen(true)}
                className="arcade-capsule arcade-capsule-primary arcade-neon-glow px-5 py-2.5 text-sm font-medium text-white transition-all duration-vibe"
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
