import { ReactNode } from 'react';
import { AppHeader } from './shell/AppHeader';
import { ROUTES, RoutePath } from './shell/router';
import { TabBar } from './shell/TabBar';
import { ToastProvider } from './shell/Toast';
import { useHashRoute } from './shell/useHashRoute';
import { PlaceholderScreen } from './screens/placeholder';
import { DashboardScreen } from './screens/DashboardScreen';
import { StudentsScreen } from './screens/StudentsScreen';
import { AttendanceScreen } from './screens/AttendanceScreen';
import { OfficeScreen } from './screens/OfficeScreen';
import { TripsScreen } from './screens/TripsScreen';
import { FuelScreen } from './screens/FuelScreen';
import { LedgerScreen } from './screens/LedgerScreen';

const placeholder = (route: RoutePath): ReactNode => (
  <PlaceholderScreen title={ROUTES[route]} />
);

/** Route-to-screen map; later tasks replace placeholders with real screens. */
const SCREENS: Record<RoutePath, ReactNode> = {
  '/dashboard': <DashboardScreen />,
  '/students': <StudentsScreen />,
  '/attendance': <AttendanceScreen />,
  '/office': <OfficeScreen />,
  '/trips': <TripsScreen />,
  '/fuel': <FuelScreen />,
  '/ledger': <LedgerScreen />,
  '/vehicle': placeholder('/vehicle'),
  '/report': placeholder('/report'),
  '/settings': placeholder('/settings'),
};

export default function App() {
  const route = useHashRoute();

  return (
    <ToastProvider>
      <div className="min-h-screen pb-24">
        <AppHeader current={route} />
        <main>{SCREENS[route]}</main>
        <TabBar current={route} />
      </div>
    </ToastProvider>
  );
}
