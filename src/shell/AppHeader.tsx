import { Bus } from 'lucide-react';
import { ROUTES, RoutePath } from './router';
import { ThemeToggle } from './ThemeToggle';

/** Sticky app header showing the current screen name with the theme toggle. */
export function AppHeader({ current }: { current: RoutePath }) {
  return (
    <header className="sticky top-0 z-30 border-b border-warm-950 bg-warm-900 text-white">
      <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="tap-target bg-white/10 text-white">
            <Bus className="h-6 w-6" aria-hidden />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-bold">Eeco Manager</p>
            <p className="text-xs text-slate-300">{ROUTES[current]}</p>
          </div>
        </div>
        <ThemeToggle />
      </div>
    </header>
  );
}
