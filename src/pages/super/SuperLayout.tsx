import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { BarChart3, Building2, Gauge, Settings, Workflow } from 'lucide-react';
import { colors } from '@/theme';
import { Loading } from '@/components/ui';
import { useSession } from '@/lib/session';
import { BottomTabBar } from '@/components/TabBar';

const SUPER_TABS = [
  { to: '/super', label: 'Overview', icon: Gauge, end: true },
  { to: '/super/gyms', label: 'Gyms', icon: Building2 },
  { to: '/super/revenue', label: 'Revenue', icon: BarChart3 },
  { to: '/super/ops', label: 'Ops', icon: Workflow },
  { to: '/super/settings', label: 'Settings', icon: Settings },
];

const TAB_PATHS = new Set(SUPER_TABS.map((t) => t.to));

export default function SuperLayout() {
  const { ready, me } = useSession();
  const { pathname } = useLocation();

  if (!ready) return <Loading dark />;
  if (!me || me.role !== 'super_admin') return <Navigate to="/login" replace />;

  const showTabs = TAB_PATHS.has(pathname);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: colors.ink }}>
      <Outlet />
      {showTabs ? <BottomTabBar items={SUPER_TABS} accent={colors.violet} dark /> : null}
    </div>
  );
}
