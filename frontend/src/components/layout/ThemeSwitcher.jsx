import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';

export default function ThemeSwitcher() {
  const { themeId, theme, themes, themeIds, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="w-full flex items-center justify-between gap-2 rounded-lg border border-theme-border bg-theme-surface/60 px-3 py-2.5 text-sm text-theme-text transition-all duration-300 hover:border-theme-accent/50 hover:bg-theme-surface"
      >
        <span className="flex items-center gap-2 min-w-0">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full bg-theme-accent shadow-[0_0_8px_var(--theme-accent)] transition-all duration-300"
            aria-hidden
          />
          <span className="truncate font-medium">{theme.label}</span>
        </span>
        <svg
          className={`h-4 w-4 shrink-0 text-theme-subtext transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Select theme"
          className="absolute bottom-full left-0 right-0 z-50 mb-2 overflow-hidden rounded-lg border border-theme-border bg-theme-surface shadow-theme-lg transition-all duration-300"
        >
          {themeIds.map((id) => {
            const item = themes[id];
            const isActive = id === themeId;

            return (
              <li key={id} role="option" aria-selected={isActive}>
                <button
                  type="button"
                  onClick={() => {
                    setTheme(id);
                    setOpen(false);
                  }}
                  className={`flex w-full items-start gap-3 px-3 py-2.5 text-left transition-all duration-300 ${
                    isActive
                      ? 'bg-theme-accent/15 text-theme-text'
                      : 'text-theme-subtext hover:bg-theme-muted/20 hover:text-theme-text'
                  }`}
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full transition-all duration-300 ${
                      isActive ? 'bg-theme-accent shadow-[0_0_6px_var(--theme-accent)]' : 'bg-theme-muted'
                    }`}
                    aria-hidden
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{item.label}</span>
                    <span className="block text-xs opacity-75">{item.description}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
