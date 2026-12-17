import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Loading } from '@/components/ui';
import { homeFor } from '@/lib/routes';
import { SessionProvider, useSession } from '@/lib/session';
import Login from '@/pages/Login';
import Onboarding from '@/pages/Onboarding';
import AdminLayout from '@/pages/admin/AdminLayout';
import Dashboard from '@/pages/admin/Dashboard';
import Members from '@/pages/admin/Members';
import Payments from '@/pages/admin/Payments';
import Grow from '@/pages/admin/Grow';
import Settings from '@/pages/admin/Settings';
import AddMember from '@/pages/admin/AddMember';
import Automations from '@/pages/admin/Automations';
import CheckIn from '@/pages/admin/CheckIn';
import MemberDetail from '@/pages/admin/MemberDetail';
import Plans from '@/pages/admin/Plans';
import Social from '@/pages/admin/Social';
import StoreScreen from '@/pages/admin/Store';
import SuperLayout from '@/pages/super/SuperLayout';
import SuperOverview from '@/pages/super/Overview';
import Gyms from '@/pages/super/Gyms';
import Revenue from '@/pages/super/Revenue';
import Ops from '@/pages/super/Ops';
import SuperSettings from '@/pages/super/Settings';
import GymDetail from '@/pages/super/GymDetail';

function HomeRedirect() {
  const { ready, me } = useSession();
  if (!ready) return <Loading dark />;
  return <Navigate to={me ? homeFor(me) : '/login'} replace />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <SessionProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/login" element={<Login />} />
            <Route path="/onboarding" element={<Onboarding />} />

            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="members" element={<Members />} />
              <Route path="payments" element={<Payments />} />
              <Route path="grow" element={<Grow />} />
              <Route path="settings" element={<Settings />} />
              <Route path="add-member" element={<AddMember />} />
              <Route path="automations" element={<Automations />} />
              <Route path="checkin" element={<CheckIn />} />
              <Route path="member/:id" element={<MemberDetail />} />
              <Route path="plans" element={<Plans />} />
              <Route path="social" element={<Social />} />
              <Route path="store" element={<StoreScreen />} />
            </Route>

            <Route path="/super" element={<SuperLayout />}>
              <Route index element={<SuperOverview />} />
              <Route path="gyms" element={<Gyms />} />
              <Route path="revenue" element={<Revenue />} />
              <Route path="ops" element={<Ops />} />
              <Route path="settings" element={<SuperSettings />} />
              <Route path="gym/:id" element={<GymDetail />} />
            </Route>

            <Route path="*" element={<HomeRedirect />} />
          </Routes>
        </BrowserRouter>
      </SessionProvider>
    </ErrorBoundary>
  );
}
