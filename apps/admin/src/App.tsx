import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from './auth/AuthProvider';
import { Layout } from './components/Layout';
import { AccessDenied, Spinner } from './components/ui';
import { canManageAdmins, canViewAudit, canViewReports, canViewSettings, canViewSupport } from './lib/permissions';
import type { Role } from './lib/types';
import { DashboardPage } from './pages/DashboardPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { RefundsPage } from './pages/RefundsPage';
import { DeliveriesPage } from './pages/DeliveriesPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { TemplatesPage } from './pages/TemplatesPage';
import { UsersPage } from './pages/UsersPage';
import { UserDetailPage } from './pages/UserDetailPage';
import { SupportPage } from './pages/SupportPage';
import { ReportsPage } from './pages/ReportsPage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { AdminsPage } from './pages/AdminsPage';
import { SettingsPage } from './pages/SettingsPage';
import { LoginPage } from './pages/LoginPage';

function AuthGate() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="route-loader">
        <span className="brand-seal">GHS</span>
        <Spinner label="Restoring your session…" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Layout />;
}

function Guarded({ allow, role, children }: { allow: (role: Role | undefined) => boolean; role: Role | undefined; children: ReactNode }) {
  return allow(role) ? <>{children}</> : <AccessDenied />;
}

export function App() {
  const { user, role } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route element={<AuthGate />}>
        <Route index element={<DashboardPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route
          path="refunds"
          element={
            <Guarded allow={canViewReports} role={role}>
              <RefundsPage />
            </Guarded>
          }
        />
        <Route path="deliveries" element={<DeliveriesPage />} />
        <Route path="collections" element={<CollectionsPage />} />
        <Route path="templates" element={<TemplatesPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="users/:id" element={<UserDetailPage />} />
        <Route
          path="support"
          element={
            <Guarded allow={canViewSupport} role={role}>
              <SupportPage />
            </Guarded>
          }
        />
        <Route
          path="reports"
          element={
            <Guarded allow={canViewReports} role={role}>
              <ReportsPage />
            </Guarded>
          }
        />
        <Route
          path="audit-logs"
          element={
            <Guarded allow={canViewAudit} role={role}>
              <AuditLogsPage />
            </Guarded>
          }
        />
        <Route
          path="admins"
          element={
            <Guarded allow={canManageAdmins} role={role}>
              <AdminsPage />
            </Guarded>
          }
        />
        <Route
          path="settings"
          element={
            <Guarded allow={canViewSettings} role={role}>
              <SettingsPage />
            </Guarded>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
