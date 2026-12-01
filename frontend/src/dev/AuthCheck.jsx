import { useState } from 'react';

import { api } from '@/api/client';
import { getTokens, isRemembered, setTokens } from '@/api/tokens';
import { useApiData } from '@/api/useApiData';
import { useAuth } from '@/auth/auth-context';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ErrorMessage from '@/components/ErrorMessage';
import Spinner from '@/components/Spinner';
import TextField from '@/components/TextField';
import { useToast } from '@/components/toast-context';

// Проверка клиента API и авторизации. Только для разработки (/ui/auth).
export default function AuthCheck() {
  const auth = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState('i.kuznetsova@medcenter-demo.ru');
  const [password, setPassword] = useState('economclinica');
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState(null);
  const [log, setLog] = useState([]);
  const specialties = useApiData(() => api('/specialties'), [auth.status]);

  const login = async () => {
    setError(null);
    try {
      await auth.staffLogin('doctor', email, password, remember);
      toast('Вход выполнен');
    } catch (e) {
      setError(e);
    }
  };

  const breakAccessAndCallFive = async () => {
    const tokens = getTokens();
    setTokens(
      { access_token: 'broken.access.token', refresh_token: tokens.refresh },
      isRemembered(),
    );
    const results = await Promise.allSettled(Array.from({ length: 5 }, () => api('/me')));
    setLog(
      results.map((r) =>
        r.status === 'fulfilled' ? `✅ ${r.value.last_name}` : `❌ ${r.reason.code}`,
      ),
    );
  };

  return (
    <>
      <Card>
        <p>
          Статус: <b>{auth.status}</b>
          {auth.user && ` · ${auth.user.last_name} ${auth.user.first_name} · роль ${auth.role}`}
        </p>
        <p>Хранилище: {getTokens() ? (isRemembered() ? 'localStorage' : 'sessionStorage') : '—'}</p>
      </Card>

      {auth.status !== 'authed' ? (
        <Card>
          <TextField label="Email врача" value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextField
            label="Пароль"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={error?.message}
          />
          <label>
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />{' '}
            Запомнить меня
          </label>
          <Button variant="main" onClick={login}>
            Войти как врач
          </Button>
        </Card>
      ) : (
        <Card>
          <Button onClick={breakAccessAndCallFive}>
            Испортить access-токен и сделать 5 запросов
          </Button>
          {log.length > 0 && <p>{log.join(' · ')}</p>}
          <Button variant="outline" onClick={auth.logout}>
            Выйти
          </Button>
        </Card>
      )}

      <Card>
        <p>Специальности (useApiData, нужен вход):</p>
        {specialties.loading && <Spinner />}
        {specialties.error && (
          <ErrorMessage title={specialties.error.message} onRetry={specialties.reload} />
        )}
        {specialties.data && <p>{specialties.data.map((s) => s.name).join(', ')}</p>}
      </Card>
    </>
  );
}
