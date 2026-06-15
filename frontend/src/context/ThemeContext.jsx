import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_THEME, THEME_IDS, THEMES } from './themes';

const STORAGE_KEY = 'idea-one-theme';

const ThemeContext = createContext(null);

function readStoredTheme() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return THEME_IDS.includes(stored) ? stored : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function ThemeProvider({ children }) {
  const [themeId, setThemeId] = useState(readStoredTheme);

  const theme = THEMES[themeId];

  useEffect(() => {
    document.documentElement.dataset.theme = themeId;
    document.documentElement.classList.toggle('dark', themeId !== 'minimalist-zen');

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

  const cycleTheme = useCallback(() => {
    const index = THEME_IDS.indexOf(themeId);
    const next = THEME_IDS[(index + 1) % THEME_IDS.length];
    setThemeId(next);
  }, [themeId]);

  const value = useMemo(
    () => ({
      themeId,
      theme,
      themes: THEMES,
      themeIds: THEME_IDS,
      setTheme,
      cycleTheme,
    }),
    [themeId, theme, setTheme, cycleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
