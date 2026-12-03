import { Navigate, Route, Routes } from 'react-router-dom';

import AppointmentPage from '@/pages/patient/AppointmentPage';
import AppointmentsPage from '@/pages/patient/AppointmentsPage';
import BookConfirmPage from '@/pages/patient/book/BookConfirmPage';
import BookDoctorPage from '@/pages/patient/book/BookDoctorPage';
import BookTimePage from '@/pages/patient/book/BookTimePage';
import DocumentsPage from '@/pages/patient/DocumentsPage';
import HomePage from '@/pages/patient/HomePage';
import MedcardPage from '@/pages/patient/MedcardPage';
import PricesPage from '@/pages/patient/PricesPage';
import ProfilePage from '@/pages/patient/ProfilePage';
import ReschedulePage from '@/pages/patient/ReschedulePage';
import ServicesPage from '@/pages/patient/services/ServicesPage';
import ServiceTimePage from '@/pages/patient/services/ServiceTimePage';
import { DOCUMENT_KINDS } from '@/utils/documents';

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
      {/* Четыре явных адреса документов: неизвестный вид уходит в «*», а не на пустую страницу. */}
      {Object.keys(DOCUMENT_KINDS).map((kind) => (
        <Route
          key={kind}
          path={`medcard/${kind}`}
          element={<DocumentsPage key={kind} kind={kind} />}
        />
      ))}
      <Route path="profile" element={<ProfilePage />} />
      <Route path="*" element={<Navigate to="/patient" replace />} />
    </Routes>
  );
}
