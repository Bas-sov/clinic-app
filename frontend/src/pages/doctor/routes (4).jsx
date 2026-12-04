import { Navigate, Route, Routes } from 'react-router-dom';

import EmptyState from '@/components/EmptyState';
import AppointmentPage from '@/pages/doctor/AppointmentPage';
import HomePage from '@/pages/doctor/HomePage';
import DoctorLayout from '@/pages/doctor/Layout';
import PatientCardPage from '@/pages/doctor/PatientCardPage';
import ProfilePage from '@/pages/doctor/ProfilePage';
import TodayPage from '@/pages/doctor/TodayPage';

// Временная страница для разделов, которые ещё не сделаны.
function Soon({ title }) {
  return (
    <DoctorLayout title={title}>
      <EmptyState title="Раздел в разработке" />
    </DoctorLayout>
  );
}

/** Все адреса кабинета врача (/doctor/...). App.jsx подключает этот файл один раз. */
export default function DoctorRoutes() {
  return (
    <Routes>
      <Route index element={<HomePage />} />
      <Route path="today" element={<TodayPage />} />
      <Route path="month" element={<Soon title="Месячный график" />} />
      <Route path="appointments/:id" element={<AppointmentPage />} />
      <Route path="patients/:id" element={<PatientCardPage />} />
      <Route path="profile" element={<ProfilePage />} />
      <Route path="*" element={<Navigate to="/doctor" replace />} />
    </Routes>
  );
}
