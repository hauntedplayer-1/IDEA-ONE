import { NAV_ITEMS } from '../../config/navigation';

function PlaceholderContent({ activeId }) {
  const activeItem = NAV_ITEMS.find((item) => item.id === activeId) ?? NAV_ITEMS[0];

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-theme-border px-8 py-6 transition-all duration-300">
        <p className="text-xs font-medium uppercase tracking-wider text-theme-subtext">
          Workspace
        </p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-theme-text">
          {activeItem.label}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-theme-subtext">
          This module is a placeholder for the MVP prototype. Content and interactions
          will be built in upcoming phases.
        </p>
      </header>

      <div className="flex flex-1 items-center justify-center p-8">
        <div className="w-full max-w-xl rounded-2xl border border-dashed border-theme-border bg-theme-surface/40 p-10 text-center transition-all duration-300">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-theme-accent/15 text-2xl text-theme-accent transition-all duration-300">
            {activeItem.icon}
          </div>
          <p className="text-lg font-medium text-theme-text">{activeItem.label}</p>
          <p className="mt-2 text-sm text-theme-subtext">
            Select a sidebar tab to preview the layout shell for each feature area.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function ContentPanel({ activeId }) {
  return (
    <main className="min-w-0 flex-1 overflow-y-auto bg-theme-bg transition-all duration-300">
      <PlaceholderContent activeId={activeId} />
    </main>
  );
}
