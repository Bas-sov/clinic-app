import { Navigate, Route, Routes } from 'react-router-dom';

import EmptyState from '@/components/EmptyState';
import AppointmentPage from '@/pages/patient/AppointmentPage';
import AppointmentsPage from '@/pages/patient/AppointmentsPage';
import HomePage from '@/pages/patient/HomePage';
import PatientLayout from '@/pages/patient/Layout';
import MedcardPage from '@/pages/patient/MedcardPage';
import ProfilePage from '@/pages/patient/ProfilePage';

// Временная страница для разделов, которые ещё не сделаны.
function Soon({ title }) {
  return (
    <PatientLayout title={title} onBack={() => window.history.back()}>
      <EmptyState title="Раздел в разработке" />
    </PatientLayout>
  );
}

/** Все адреса кабинета пациента (/patient/...). App.jsx подключает этот файл один раз. */
export default function PatientRoutes() {
  return (
    <Routes>
      <Route index element={<HomePage />} />
      <Route path="book/*" element={<Soon title="Запись на приём" />} />
      <Route path="services/*" element={<Soon title="Услуги без первичного приёма" />} />
      <Route path="prices" element={<Soon title="Прайс-лист" />} />
      <Route path="medcard" element={<MedcardPage />} />
      <Route path="medcard/appointments" element={<AppointmentsPage />} />
      <Route path="medcard/appointments/:id" element={<AppointmentPage />} />
      <Route path="medcard/analyses" element={<Soon title="Анализы" />} />
      <Route path="medcard/sick-leaves" element={<Soon title="Больничные" />} />
      <Route path="medcard/certificates" element={<Soon title="Справки" />} />
      <Route path="medcard/prescriptions" element={<Soon title="Рецепты" />} />
      <Route path="profile" element={<ProfilePage />} />
      <Route path="*" element={<Navigate to="/patient" replace />} />
    </Routes>
  );
}
