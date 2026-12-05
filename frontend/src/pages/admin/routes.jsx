import { Navigate, Route, Routes } from 'react-router-dom';

import EmptyState from '@/components/EmptyState';
import AppointmentPage from '@/pages/admin/AppointmentPage';
import AppointmentsPage from '@/pages/admin/AppointmentsPage';
import BookPage from '@/pages/admin/BookPage';
import AdminLayout from '@/pages/admin/Layout';
import ProfilePage from '@/pages/admin/ProfilePage';
import ReschedulePage from '@/pages/admin/ReschedulePage';
import ScheduleCreatePage from '@/pages/admin/ScheduleCreatePage';
import SchedulePage from '@/pages/admin/SchedulePage';

// Временная страница для разделов, которые ещё не сделаны.
function Soon({ title }) {
  return (
    <AdminLayout title={title}>
      <EmptyState title="Раздел в разработке" />
    </AdminLayout>
  );
}

/** Все адреса кабинета администратора (/admin/...). App.jsx подключает этот файл один раз. */
export default function AdminRoutes() {
  return (
    <Routes>
      <Route index element={<AppointmentsPage />} />
      <Route path="appointments/new" element={<BookPage />} />
      <Route path="appointments/:id" element={<AppointmentPage />} />
      <Route path="appointments/:id/reschedule" element={<ReschedulePage />} />
      <Route path="schedule" element={<SchedulePage />} />
      <Route path="schedule/new" element={<ScheduleCreatePage />} />
      <Route path="doctors" element={<Soon title="Врачи" />} />
      <Route path="patients" element={<Soon title="Пациенты" />} />
      <Route path="services" element={<Soon title="Прайс-лист" />} />
      <Route path="profile" element={<ProfilePage />} />
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
