import {useCallback, useEffect, useState} from 'react';

export type ThemeMode = 'light' | 'dark' | 'auto';

export const THEME_STORAGE_KEY = 'univpro_theme_mode_v1';

function getStoredThemeMode(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'auto') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'light';
}

function resolveIsDark(mode: ThemeMode): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

function applyThemeToDocument(mode: ThemeMode) {
  const isDark = resolveIsDark(mode);
  const root = document.documentElement;
  if (isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', isDark ? '#020617' : '#0A1931');
  }
}

export function useThemeMode() {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() =>
    getStoredThemeMode()
  );
  const [isDark, setIsDark] = useState<boolean>(() =>
    resolveIsDark(getStoredThemeMode())
  );

  const setThemeMode = useCallback((nextMode: ThemeMode) => {
    setThemeModeState(nextMode);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextMode);
    } catch {
      // ignore storage errors
    }
    applyThemeToDocument(nextMode);
    setIsDark(resolveIsDark(nextMode));
  }, []);

  const toggleLightDark = useCallback(() => {
    const currentlyDark = resolveIsDark(themeMode);
    setThemeMode(currentlyDark ? 'light' : 'dark');
  }, [themeMode, setThemeMode]);

  useEffect(() => {
    applyThemeToDocument(themeMode);
    setIsDark(resolveIsDark(themeMode));

    if (themeMode !== 'auto' || typeof window === 'undefined') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemChange = () => {
      applyThemeToDocument('auto');
      setIsDark(media.matches);
    };
    media.addEventListener('change', onSystemChange);
    return () => media.removeEventListener('change', onSystemChange);
  }, [themeMode]);

  return {
    themeMode,
    isDark,
    setThemeMode,
    toggleLightDark,
  };
}
