export type RoutePath =
  | '/dashboard'
  | '/students'
  | '/attendance'
  | '/office'
  | '/trips'
  | '/fuel'
  | '/ledger'
  | '/vehicle'
  | '/report'
  | '/settings';

/** Canonical route table: hash routes work offline without server rewrites. */
export const ROUTES: Record<RoutePath, string> = {
  '/dashboard': 'Dashboard',
  '/students': 'Kids',
  '/attendance': 'Attendance',
  '/office': 'Office',
  '/trips': 'Trips',
  '/fuel': 'CNG / Fuel',
  '/ledger': 'Ledger',
  '/vehicle': 'Vehicle',
  '/report': 'Report',
  '/settings': 'Settings',
};

export const DEFAULT_ROUTE: RoutePath = '/dashboard';

/** Routes reachable from the "More" tab of the bottom bar. */
export const MORE_ROUTES: RoutePath[] = [
  '/attendance',
  '/trips',
  '/vehicle',
  '/report',
  '/settings',
];

export function isRoutePath(value: string): value is RoutePath {
  return Object.prototype.hasOwnProperty.call(ROUTES, value);
}

/** Parse a raw location.hash like '#/students' (or '') into a known route. */
export function parseHash(hash: string): RoutePath {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const path = raw.startsWith('/') ? raw : `/${raw}`;
  return isRoutePath(path) ? path : DEFAULT_ROUTE;
}

/** Navigate to a hash route; safe to call from anywhere. */
export function navigate(to: RoutePath): void {
  if (window.location.hash !== `#${to}`) {
    window.location.hash = `#${to}`;
  }
}
