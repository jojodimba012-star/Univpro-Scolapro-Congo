import {useCallback, useEffect, useState} from 'react';

export type FontSizeOption = 'small' | 'normal' | 'large' | 'xlarge';

export const FONT_SIZE_STORAGE_KEY = 'univpro_user_font_sizes_v1';

export const FONT_SIZE_OPTIONS: Array<{
  id: FontSizeOption;
  label: string;
  px: number;
  sampleClass: string;
}> = [
  {id: 'small', label: 'Petit', px: 14, sampleClass: 'text-[14px]'},
  {id: 'normal', label: 'Normal', px: 16, sampleClass: 'text-[16px]'},
  {id: 'large', label: 'Grand', px: 18, sampleClass: 'text-[18px]'},
  {id: 'xlarge', label: 'Très Grand', px: 20, sampleClass: 'text-[20px]'},
];

function readAllPreferences(): Record<string, FontSizeOption> {
  try {
    const raw = localStorage.getItem(FONT_SIZE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, FontSizeOption>;
  } catch {
    return {};
  }
}

function getValidFontSize(value: unknown): FontSizeOption {
  if (
    value === 'small' ||
    value === 'normal' ||
    value === 'large' ||
    value === 'xlarge'
  ) {
    return value;
  }
  return 'normal';
}

export function getStoredFontSizeForUser(userId: string | null): FontSizeOption {
  if (!userId) return 'normal';
  const prefs = readAllPreferences();
  return getValidFontSize(prefs[userId]);
}

function applyFontSizeToDocument(size: FontSizeOption) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.fontSize = size;
}

export function useFontSize(userId: string | null) {
  const [fontSize, setFontSizeState] = useState<FontSizeOption>(() => {
    const initial = getStoredFontSizeForUser(userId);
    applyFontSizeToDocument(initial);
    return initial;
  });

  useEffect(() => {
    const stored = getStoredFontSizeForUser(userId);
    setFontSizeState(stored);
    applyFontSizeToDocument(stored);
  }, [userId]);

  const setFontSize = useCallback(
    (nextSize: FontSizeOption) => {
      setFontSizeState(nextSize);
      applyFontSizeToDocument(nextSize);
      if (!userId) return;
      try {
        const prefs = readAllPreferences();
        prefs[userId] = nextSize;
        localStorage.setItem(FONT_SIZE_STORAGE_KEY, JSON.stringify(prefs));
      } catch {
        // ignore storage errors
      }
    },
    [userId]
  );

  return {fontSize, setFontSize};
}
