import { House, LogOut, SearchX } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useAuth } from '@/auth/auth-context';
import Button from '@/components/Button';
import EmptyState from '@/components/EmptyState';

/**
 * Неизвестный адрес. Нарочно не перенаправляет сам: автопереход отсюда вместе с переходом
 * «вошедший → свой кабинет» может замкнуться в бесконечный круг.
 * Вошедшему даём и «Выйти»: если его кабинет недоступен, «На главную» вернёт его сюда же.
 */
export default function NotFoundPage() {
  const { status, logout } = useAuth();

  return (
    <main style={{ display: 'grid', placeItems: 'center', minHeight: '100%', padding: 20 }}>
      <EmptyState
        icon={SearchX}
        title="Страница не найдена"
        action={
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
            <Button as={Link} to="/" variant="main" icon={House}>
              На главную
            </Button>
            {status === 'authed' && (
              <Button variant="outline" icon={LogOut} onClick={logout}>
                Выйти
              </Button>
            )}
          </div>
        }
      >
        Возможно, адрес набран с ошибкой или раздел ещё не готов.
      </EmptyState>
    </main>
  );
}
