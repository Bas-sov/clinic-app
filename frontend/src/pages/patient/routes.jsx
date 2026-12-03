import { Navigate, Route, Routes } from 'react-router-dom';

import EmptyState from '@/components/EmptyState';
import AppointmentPage from '@/pages/patient/AppointmentPage';
import AppointmentsPage from '@/pages/patient/AppointmentsPage';
import BookConfirmPage from '@/pages/patient/book/BookConfirmPage';
import BookDoctorPage from '@/pages/patient/book/BookDoctorPage';
import BookTimePage from '@/pages/patient/book/BookTimePage';
import HomePage from '@/pages/patient/HomePage';
import PatientLayout from '@/pages/patient/Layout';
import MedcardPage from '@/pages/patient/MedcardPage';
import PricesPage from '@/pages/patient/PricesPage';
import ProfilePage from '@/pages/patient/ProfilePage';
import ReschedulePage from '@/pages/patient/ReschedulePage';
import ServicesPage from '@/pages/patient/services/ServicesPage';
import ServiceTimePage from '@/pages/patient/services/ServiceTimePage';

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
      <Route path="book" element={<BookDoctorPage />} />
      <Route path="book/time" element={<BookTimePage />} />
      <Route path="book/confirm" element={<BookConfirmPage />} />
      <Route path="services" element={<ServicesPage />} />
      <Route path="services/time" element={<ServiceTimePage />} />
      <Route path="prices" element={<PricesPage />} />
      <Route path="medcard" element={<MedcardPage />} />
      <Route path="medcard/appointments" element={<AppointmentsPage />} />
      <Route path="medcard/appointments/:id" element={<AppointmentPage />} />
      <Route path="medcard/appointments/:id/reschedule" element={<ReschedulePage />} />
      <Route path="medcard/analyses" element={<Soon title="Анализы" />} />
      <Route path="medcard/sick-leaves" element={<Soon title="Больничные" />} />
      <Route path="medcard/certificates" element={<Soon title="Справки" />} />
      <Route path="medcard/prescriptions" element={<Soon title="Рецепты" />} />
      <Route path="profile" element={<ProfilePage />} />
      <Route path="*" element={<Navigate to="/patient" replace />} />
    </Routes>
  );
}
