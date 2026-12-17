import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, LayoutDashboard, Settings, Sparkles, Users, Wallet } from 'lucide-react';
import { colors } from '@/theme';
import { Loading, T } from '@/components/ui';
import { useSession } from '@/lib/session';
import { BottomTabBar } from '@/components/TabBar';

const ADMIN_TABS = [
  { to: '/admin', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/admin/members', label: 'Members', icon: Users },
  { to: '/admin/payments', label: 'Money', icon: Wallet },
  { to: '/admin/grow', label: 'Grow', icon: Sparkles },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

const TAB_PATHS = new Set(ADMIN_TABS.map((t) => t.to));

export default function AdminLayout() {
  const { ready, me, actingGym, actAsGym } = useSession();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  if (!ready) return <Loading />;
  if (!me) return <Navigate to="/login" replace />;
  if (me.role === 'super_admin' && !actingGym) return <Navigate to="/super" replace />;
  if (me.role === 'owner' && me.needsGym) return <Navigate to="/onboarding" replace />;
  if (me.role === 'member') return <Navigate to="/login" replace />;

  const showTabs = TAB_PATHS.has(pathname);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: colors.bg }}>
      {actingGym ? (
        <div
          style={{
            backgroundColor: colors.violet,
            paddingTop: 10,
            paddingBottom: 10,
            paddingLeft: 16,
            paddingRight: 16,
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            position: 'sticky',
            top: 0,
            zIndex: 50,
          }}
        >
          <Eye size={16} color={colors.white} />
          <T size={13} weight="bold" color={colors.white} style={{ flex: 1 }} numberOfLines={1}>
            Viewing as {actingGym.name}
          </T>
          <button
            type="button"
            onClick={() => {
              actAsGym(null);
              navigate('/super', { replace: true });
            }}
            className="cursor-pointer border-none"
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              backgroundColor: 'rgba(255,255,255,0.2)',
              borderRadius: 99,
              paddingLeft: 10,
              paddingRight: 10,
              paddingTop: 4,
              paddingBottom: 4,
            }}
          >
            <ArrowLeft size={14} color={colors.white} />
            <T size={12} weight="bold" color={colors.white}>
              Back to HQ
            </T>
          </button>
        </div>
      ) : null}
      <Outlet />
      {showTabs ? <BottomTabBar items={ADMIN_TABS} accent={colors.lime} /> : null}
    </div>
  );
}
