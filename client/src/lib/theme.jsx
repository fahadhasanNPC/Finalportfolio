import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { THEMES } from '@shared/schemas.js';

const ThemeContext = createContext(null);
const KEY = 'pf_theme';

function readSaved() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function ThemeProvider({ children }) {
  const [userTheme, setUserTheme] = useState(readSaved);
  const [defaultTheme, setDefaultTheme] = useState('knight');
  const theme = THEMES.some((t) => t.id === userTheme) ? userTheme : defaultTheme;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    const t = THEMES.find((x) => x.id === theme);
    if (meta && t) meta.setAttribute('content', t.swatch[0]);
  }, [theme]);

  const setTheme = useCallback((id) => {
    setUserTheme(id);
    try {
      localStorage.setItem(KEY, id);
    } catch {
      /* storage blocked: theme still applies for this visit */
    }
  }, []);

  const cycleTheme = useCallback(() => {
    const i = THEMES.findIndex((t) => t.id === theme);
    setTheme(THEMES[(i + 1) % THEMES.length].id);
  }, [theme, setTheme]);

  const value = useMemo(
    () => ({ theme, themes: THEMES, setTheme, cycleTheme, setDefaultTheme }),
    [theme, setTheme, cycleTheme]
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
