import { NAV_ITEMS } from '../../config/navigation';
import ThemeSwitcher from './ThemeSwitcher';

export default function Sidebar({ activeId, onNavigate }) {
  return (
    <aside
      className="flex h-full w-64 shrink-0 flex-col transition-all duration-vibe"
      style={{
        background: 'rgba(0, 0, 0, 0.22)',
        backdropFilter: 'blur(24px) saturate(180%)',
        WebkitBackdropFilter: 'blur(24px) saturate(180%)',
        borderRight: '1px solid rgba(255, 255, 255, 0.07)',
      }}
    >
      <div
        className="px-5 py-6"
        style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.07)' }}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-vibe-neon-pink text-lg font-bold text-white shadow-vibe-glow-pink transition-all duration-vibe">
            I
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-vibe-text">
              Idea<span className="text-vibe-neon-pink">-One</span>
            </h1>
            <p className="text-xs text-vibe-neon-cyan/70">Study Environment</p>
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
                  className={`arcade-nav-item flex w-full items-center gap-3 rounded-full px-3 py-2.5 text-left text-sm transition-all duration-vibe ${
                    isActive
                      ? 'arcade-nav-active'
                      : 'text-vibe-text/60'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs transition-all duration-vibe ${
                      isActive
                        ? 'bg-vibe-neon-pink/25 text-vibe-neon-pink shadow-vibe-glow-pink'
                        : 'bg-vibe-border-solid text-vibe-text/60'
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

      <div
        className="p-4"
        style={{ borderTop: '1px solid rgba(255, 255, 255, 0.07)' }}
      >
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-vibe-neon-cyan/60">
          Vibe
        </p>
        <ThemeSwitcher />
      </div>
    </aside>
  );
}
