import { Navigate, Route, Routes } from 'react-router-dom';

import HomePage from '@/pages/patient/HomePage';
import ProfilePage from '@/pages/patient/ProfilePage';

/** Все адреса кабинета пациента (/patient/...). App.jsx подключает этот файл один раз. */
export default function PatientRoutes() {
  return (
    <Routes>
      <Route index element={<HomePage />} />
      <Route path="profile" element={<ProfilePage />} />
      <Route path="*" element={<Navigate to="/patient" replace />} />
    </Routes>
  );
}
