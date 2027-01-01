export type Theme = 'light' | 'dark';

/** localStorage key persisting the theme choice across refreshes (Requirement 9.1). */
export const THEME_STORAGE_KEY = 'eeco-theme';

export function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark';
}

/** Warm slate/emerald light theme is the default when nothing valid is stored. */
export function readStoredTheme(): Theme {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(stored) ? stored : 'light';
  } catch {
    return 'light';
  }
}

export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#0f172a' : '#faf6f0');
}

export function applyStoredTheme(): void {
  applyTheme(readStoredTheme());
}

export function persistTheme(theme: Theme): void {
  applyTheme(theme);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage may be unavailable (private mode); the in-memory class still applies.
  }
}
