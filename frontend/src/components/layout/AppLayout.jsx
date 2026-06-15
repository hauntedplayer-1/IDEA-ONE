import { useState } from 'react';
import { DEFAULT_NAV_ID } from '../../config/navigation';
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

  return (
    <ViewportGuard>
      <div className="flex h-full w-full transition-all duration-300">
        <Sidebar activeId={activeId} onNavigate={setActiveId} />
        <ContentPanel activeId={activeId} />
      </div>
    </ViewportGuard>
  );
}
