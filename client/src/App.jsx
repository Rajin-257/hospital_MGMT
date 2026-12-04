import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './lib/auth';
import AppLayout from './components/AppLayout';
import Login from './pages/Login';
import FindReport from './pages/FindReport';
import Dashboard from './pages/Dashboard';
import Account from './pages/Account';
import Hospitals from './pages/admin/Hospitals';
import Agencies from './pages/admin/Agencies';
import HospitalAgencies from './pages/hospital/Agencies';
import Workers from './pages/hospital/Workers';
import Reports from './pages/hospital/Reports';
import AgencyReports from './pages/agency/AgencyReports';

function Protected({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-[var(--color-ink-soft)]">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/app" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<FindReport />} />
      <Route path="/login" element={<Login />} />
      <Route path="/find-report" element={<Navigate to="/" replace />} />

      <Route
        path="/app"
        element={
          <Protected>
            <AppLayout />
          </Protected>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="account" element={<Account />} />

        <Route
          path="hospitals"
          element={
            <Protected roles={['SUPER_ADMIN']}>
              <Hospitals />
            </Protected>
          }
        />
        <Route
          path="agencies"
          element={
            <Protected roles={['SUPER_ADMIN']}>
              <Agencies />
            </Protected>
          }
        />

        <Route
          path="hospital-agencies"
          element={
            <Protected roles={['HOSPITAL']}>
              <HospitalAgencies />
            </Protected>
          }
        />
        <Route
          path="workers"
          element={
            <Protected roles={['HOSPITAL']}>
              <Workers />
            </Protected>
          }
        />
        <Route path="workers/:id" element={<Navigate to="/app/workers" replace />} />
        <Route
          path="reports"
          element={
            <Protected roles={['HOSPITAL']}>
              <Reports />
            </Protected>
          }
        />

        <Route
          path="agency-reports"
          element={
            <Protected roles={['AGENCY']}>
              <AgencyReports />
            </Protected>
          }
        />
        <Route path="agency-reports/:id" element={<Navigate to="/app/agency-reports" replace />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
