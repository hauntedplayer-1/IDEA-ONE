import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { DEFAULT_THEME, THEME_CLASS_NAMES, THEME_IDS, THEMES } from './themes';

const STORAGE_KEY = 'idea-one-vibe';

const ThemeContext = createContext(null);

function readStoredTheme() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return THEME_IDS.includes(stored) ? stored : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

function applyThemeClass(themeId) {
  const themeClass = THEMES[themeId].className;

  for (const el of [document.documentElement, document.body]) {
    THEME_CLASS_NAMES.forEach((name) => el.classList.remove(name));
    el.classList.add(themeClass);
  }

  document.documentElement.classList.toggle('dark', themeId !== DEFAULT_THEME);
}

export function ThemeProvider({ children }) {
  const [themeId, setThemeId] = useState(readStoredTheme);

  const theme = THEMES[themeId];

  useLayoutEffect(() => {
    applyThemeClass(themeId);
  }, [themeId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, themeId);
    } catch {
      // Ignore storage failures in private browsing.
    }
  }, [themeId]);

  const setTheme = useCallback((id) => {
    if (THEME_IDS.includes(id)) {
      setThemeId(id);
    }
  }, []);

  const value = useMemo(
    () => ({
      themeId,
      theme,
      themes: THEMES,
      themeIds: THEME_IDS,
      themeClass: theme.className,
      setTheme,
    }),
    [themeId, theme, setTheme],
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

if (typeof document !== 'undefined') {
  applyThemeClass(readStoredTheme());
}
