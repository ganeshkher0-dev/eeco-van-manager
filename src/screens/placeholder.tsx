import { ReactNode } from 'react';

/**
 * Placeholder screen shared by every route until the real screens land in
 * later tasks. Each future screen replaces its entry in the App route map.
 */
export function PlaceholderScreen({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section className="mx-auto w-full max-w-lg px-4 py-6">
      <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">{title}</h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        This screen is planned in a later task. The shared shell you see now (routes, bottom tabs,
        theme toggle, toasts) is complete.
      </p>
      {children}
    </section>
  );
}
