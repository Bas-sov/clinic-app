import { Navigate, Route, Routes } from 'react-router-dom';

import AppointmentPage from '@/pages/doctor/AppointmentPage';
import HomePage from '@/pages/doctor/HomePage';
import MonthPage from '@/pages/doctor/MonthPage';
import PatientCardPage from '@/pages/doctor/PatientCardPage';
import ProfilePage from '@/pages/doctor/ProfilePage';
import TodayPage from '@/pages/doctor/TodayPage';

/** Все адреса кабинета врача (/doctor/...). App.jsx подключает этот файл один раз. */
export default function DoctorRoutes() {
  return (
    <Routes>
      <Route index element={<HomePage />} />
      <Route path="today" element={<TodayPage />} />
      <Route path="month" element={<MonthPage />} />
      <Route path="appointments/:id" element={<AppointmentPage />} />
      <Route path="patients/:id" element={<PatientCardPage />} />
      <Route path="profile" element={<ProfilePage />} />
      <Route path="*" element={<Navigate to="/doctor" replace />} />
    </Routes>
  );
}
