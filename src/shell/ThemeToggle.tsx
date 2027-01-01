import { Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { persistTheme, readStoredTheme, Theme } from './theme';

/** Header control that switches the `dark` class on <html> and persists the choice. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => readStoredTheme());

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    persistTheme(next);
  };

  return (
    <button
      type="button"
      className="tap-target bg-white/10 text-white transition-colors hover:bg-white/20"
      onClick={toggle}
      aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      {theme === 'dark' ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
    </button>
  );
}
