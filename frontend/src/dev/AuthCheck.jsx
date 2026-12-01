import { useState } from 'react';
import { Link } from 'react-router-dom';

import { api } from '@/api/client';
import { getTokens, isRemembered, setTokens } from '@/api/tokens';
import { useApiData } from '@/api/useApiData';
import { HOME_BY_ROLE, useAuth } from '@/auth/auth-context';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ErrorMessage from '@/components/ErrorMessage';
import Spinner from '@/components/Spinner';
import Tabs from '@/components/Tabs';
import TextField from '@/components/TextField';
import { useToast } from '@/components/toast-context';

// Тестовые сотрудники из db/seed.sql (пароль — в первой строке seed.sql).
const TEST_EMAILS = {
  doctor: 'e.sokolova@medcenter-demo.ru',
  admin: 'a.smirnova@medcenter-demo.ru',
};

// Проверка клиента API и временный вход для разработки (/ui/auth).
// Нужна, пока нет настоящих экранов входа; в сборку не попадает.
export default function AuthCheck() {
  const auth = useAuth();
  const toast = useToast();
  const [role, setRole] = useState('doctor');
  const [email, setEmail] = useState(TEST_EMAILS.doctor);
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState(null);
  const [log, setLog] = useState([]);
  const specialties = useApiData(() => api('/specialties'), [auth.status]);

  const chooseRole = (value) => {
    setRole(value);
    setEmail(TEST_EMAILS[value]);
    setError(null);
  };

  const login = async () => {
    setError(null);
    try {
      await auth.staffLogin(role, email, password, remember);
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
          <Tabs
            label="Роль"
            value={role}
            onChange={chooseRole}
            items={[
              { value: 'doctor', label: 'Врач' },
              { value: 'admin', label: 'Администратор' },
            ]}
          />
          <TextField label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextField
            label="Пароль"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint="Тестовый пароль — в первой строке db/seed.sql"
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
            Войти
          </Button>
        </Card>
      ) : (
        <Card>
          <Button variant="main" as={Link} to={HOME_BY_ROLE[auth.role]}>
            Перейти в кабинет
          </Button>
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
