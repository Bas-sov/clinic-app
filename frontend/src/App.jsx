import { lazy, Suspense } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';

import RequireRole from '@/auth/RequireRole';
import ErrorBoundary from '@/components/ErrorBoundary';
import AdminRoutes from '@/pages/admin/routes';
import GuestOnly from '@/pages/auth/GuestOnly';
import NotFoundPage from '@/pages/auth/NotFoundPage';
import PatientLoginPage from '@/pages/auth/PatientLoginPage';
import RoleSelectPage from '@/pages/auth/RoleSelectPage';
import StaffLoginPage from '@/pages/auth/StaffLoginPage';
import DoctorRoutes from '@/pages/doctor/routes';
import PatientRoutes from '@/pages/patient/routes';

// Витрина компонентов подключается только в режиме разработки и не попадает в сборку.
const UiShowcase = import.meta.env.DEV ? lazy(() => import('@/dev/UiShowcase')) : null;

export default function App() {
  const { pathname } = useLocation();

  return (
    <ErrorBoundary resetKey={pathname}>
      <AppRoutes />
    </ErrorBoundary>
  );
}

function AppRoutes() {
  return (
    <Routes>
      {UiShowcase && (
        <Route
          path="/ui/*"
          element={
            <Suspense fallback={null}>
              <UiShowcase />
            </Suspense>
          }
        />
      )}

      <Route
        path="/"
        element={
          <GuestOnly>
            <RoleSelectPage />
          </GuestOnly>
        }
      />
      <Route
        path="/login/patient"
        element={
          <GuestOnly>
            <PatientLoginPage />
          </GuestOnly>
        }
      />
      {['doctor', 'admin'].map((role) => (
        <Route
          key={role}
          path={`/login/${role}`}
          element={
            <GuestOnly>
              <StaffLoginPage role={role} />
            </GuestOnly>
          }
        />
      ))}

      <Route
        path="/patient/*"
        element={
          <RequireRole role="patient">
            <PatientRoutes />
          </RequireRole>
        }
      />
      <Route
        path="/doctor/*"
        element={
          <RequireRole role="doctor">
            <DoctorRoutes />
          </RequireRole>
        }
      />
      <Route
        path="/admin/*"
        element={
          <RequireRole role="admin">
            <AdminRoutes />
          </RequireRole>
        }
      />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
