import { Navigate, Route, Routes } from 'react-router-dom';

import AppointmentPage from '@/pages/admin/AppointmentPage';
import AppointmentsPage from '@/pages/admin/AppointmentsPage';
import BookPage from '@/pages/admin/BookPage';
import DoctorCreatePage from '@/pages/admin/DoctorCreatePage';
import DoctorPage from '@/pages/admin/DoctorPage';
import DoctorsPage from '@/pages/admin/DoctorsPage';
import PatientCreatePage from '@/pages/admin/PatientCreatePage';
import PatientEditPage from '@/pages/admin/PatientEditPage';
import PatientPage from '@/pages/admin/PatientPage';
import PatientsPage from '@/pages/admin/PatientsPage';
import ProfilePage from '@/pages/admin/ProfilePage';
import ReschedulePage from '@/pages/admin/ReschedulePage';
import ScheduleCreatePage from '@/pages/admin/ScheduleCreatePage';
import SchedulePage from '@/pages/admin/SchedulePage';
import ServicePage from '@/pages/admin/ServicePage';
import ServicesPage from '@/pages/admin/ServicesPage';
import SpecialtiesPage from '@/pages/admin/SpecialtiesPage';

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
      <Route path="doctors" element={<DoctorsPage />} />
      <Route path="doctors/new" element={<DoctorCreatePage />} />
      <Route path="doctors/:id" element={<DoctorPage />} />
      <Route path="patients" element={<PatientsPage />} />
      <Route path="patients/new" element={<PatientCreatePage />} />
      <Route path="patients/:id" element={<PatientPage />} />
      <Route path="patients/:id/edit" element={<PatientEditPage />} />
      <Route path="services" element={<ServicesPage />} />
      <Route path="services/new" element={<ServicePage />} />
      <Route path="services/:id" element={<ServicePage />} />
      <Route path="specialties" element={<SpecialtiesPage />} />
      <Route path="profile" element={<ProfilePage />} />
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
