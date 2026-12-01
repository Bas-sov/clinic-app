import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);

/** Кто вошёл и действия входа/выхода. Работает только внутри <AuthProvider>. */
export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth работает только внутри <AuthProvider>');
  return auth;
}

/** Главная страница кабинета для каждой роли. */
export const HOME_BY_ROLE = {
  patient: '/patient',
  doctor: '/doctor',
  admin: '/admin',
};
