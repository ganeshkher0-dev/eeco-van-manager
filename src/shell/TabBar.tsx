import { CalendarCheck, Car, FileText, Fuel, LayoutDashboard, MoreHorizontal, Route, Settings, Users, Wallet, Briefcase } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { MORE_ROUTES, navigate, RoutePath } from './router';

interface PrimaryTab {
  route: RoutePath;
  label: string;
  icon: typeof LayoutDashboard;
}

const PRIMARY_TABS: PrimaryTab[] = [
  { route: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { route: '/students', label: 'Kids', icon: Users },
  { route: '/office', label: 'Office', icon: Briefcase },
  { route: '/fuel', label: 'Fuel', icon: Fuel },
  { route: '/ledger', label: 'Ledger', icon: Wallet },
];

interface MoreItem {
  route: RoutePath;
  label: string;
  icon: typeof LayoutDashboard;
}

const MORE_ITEMS: MoreItem[] = [
  { route: '/attendance', label: 'Attendance', icon: CalendarCheck },
  { route: '/trips', label: 'Trips', icon: Route },
  { route: '/vehicle', label: 'Vehicle', icon: Car },
  { route: '/report', label: 'Report', icon: FileText },
  { route: '/settings', label: 'Settings', icon: Settings },
];

/** Sticky bottom tab bar, one-hand reachable, 44px+ targets (Requirement 9.1). */
export function TabBar({ current }: { current: RoutePath }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = MORE_ROUTES.includes(current);

  useEffect(() => {
    setMoreOpen(false);
  }, [current]);

  const moreRef = useRef<HTMLDivElement | null>(null);

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-warm-800 dark:bg-warm-900/95"
      aria-label="Main navigation"
    >
      <div className="mx-auto flex max-w-lg items-stretch justify-between px-1">
        {PRIMARY_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = current === tab.route;
          return (
            <button
              key={tab.route}
              type="button"
              onClick={() => navigate(tab.route)}
              aria-current={active ? 'page' : undefined}
              className={`tap-target flex-1 flex-col gap-0.5 rounded-lg px-1 py-1.5 text-[11px] font-semibold transition-colors ${
                active
                  ? 'text-accent-600 dark:text-accent-400'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="h-6 w-6" aria-hidden />
              {tab.label}
            </button>
          );
        })}
        <div className="relative flex-1" ref={moreRef}>
          <button
            type="button"
            onClick={() => setMoreOpen((open) => !open)}
            aria-expanded={moreOpen}
            aria-haspopup="menu"
            aria-current={moreActive ? 'page' : undefined}
            className={`tap-target w-full flex-col gap-0.5 rounded-lg px-1 py-1.5 text-[11px] font-semibold transition-colors ${
              moreActive || moreOpen
                ? 'text-accent-600 dark:text-accent-400'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <MoreHorizontal className="h-6 w-6" aria-hidden />
            More
          </button>
          {moreOpen && (
            <div
              role="menu"
              className="absolute bottom-[calc(100%+8px)] right-0 w-44 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-xl dark:border-warm-800 dark:bg-warm-900"
            >
              {MORE_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.route}
                    type="button"
                    role="menuitem"
                    onClick={() => navigate(item.route)}
                    className={`tap-target flex w-full items-center gap-3 px-4 text-left text-sm font-medium ${
                      current === item.route
                        ? 'text-accent-600 dark:text-accent-400'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
