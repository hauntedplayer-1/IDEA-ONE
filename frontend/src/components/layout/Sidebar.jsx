import { NAV_ITEMS } from '../../config/navigation';
import ThemeSwitcher from './ThemeSwitcher';

export default function Sidebar({ activeId, onNavigate }) {
  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-theme-border bg-theme-surface/80 backdrop-blur-sm transition-all duration-300">
      <div className="border-b border-theme-border px-5 py-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-theme-accent text-lg font-bold text-theme-accent-fg shadow-theme-glow transition-all duration-300">
            I
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-theme-text">
              Idea<span className="text-theme-accent">-One</span>
            </h1>
            <p className="text-xs text-theme-subtext">Study Environment</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        <ul className="space-y-1">
          {NAV_ITEMS.map(({ id, label, icon }) => {
            const isActive = id === activeId;

            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => onNavigate(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-all duration-300 ${
                    isActive
                      ? 'bg-theme-accent/15 font-medium text-theme-text shadow-theme-glow'
                      : 'text-theme-subtext hover:bg-theme-muted/15 hover:text-theme-text'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs transition-all duration-300 ${
                      isActive
                        ? 'bg-theme-accent/20 text-theme-accent'
                        : 'bg-theme-muted/20 text-theme-subtext'
                    }`}
                    aria-hidden
                  >
                    {icon}
                  </span>
                  <span className="truncate">{label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-theme-border p-4">
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-theme-subtext">
          Vibe
        </p>
        <ThemeSwitcher />
      </div>
    </aside>
  );
}
