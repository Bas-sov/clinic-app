import { Navigate, useLocation } from 'react-router-dom';

import { HOME_BY_ROLE, useAuth } from '@/auth/auth-context';
import Spinner from '@/components/Spinner';

/**
 * Экраны выбора роли и входа — только для гостя. Вошедшего ведём туда, куда он шёл до входа
 * (адрес запоминает RequireRole), если это его кабинет, иначе — на главную его кабинета.
 * Срабатывает и сразу после успешного входа, поэтому формам входа переходить самим не нужно.
 */
export default function GuestOnly({ children }) {
  const { status, role } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div style={{ display: 'grid', placeItems: 'center', height: '100%' }}>
        <Spinner size={32} />
      </div>
    );
  }
  if (status === 'authed') {
    const home = HOME_BY_ROLE[role];
    const from = location.state?.from;
    const target = from?.pathname.startsWith(home) ? from.pathname + from.search : home;
    return <Navigate to={target} replace />;
  }
  return children;
}
