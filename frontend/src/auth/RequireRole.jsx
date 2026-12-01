import { Navigate, useLocation } from 'react-router-dom';

import { HOME_BY_ROLE, useAuth } from '@/auth/auth-context';
import Spinner from '@/components/Spinner';

/**
 * Пускает на страницы роли только вошедших с этой ролью.
 * Не вошёл → вход этой роли (после входа вернём на исходный адрес). Чужая роль → свой кабинет.
 * Это удобство интерфейса; настоящая проверка прав — на бэкенде при каждом запросе.
 */
export default function RequireRole({ role, children }) {
  const { status, role: currentRole } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div
        style={{
          display: 'grid',
          placeItems: 'center',
          height: '100%',
          color: 'var(--color-primary)',
        }}
      >
        <Spinner size={32} />
      </div>
    );
  }
  if (status === 'guest') {
    return <Navigate to={`/login/${role}`} replace state={{ from: location }} />;
  }
  if (currentRole !== role) {
    return <Navigate to={HOME_BY_ROLE[currentRole]} replace />;
  }
  return children;
}
