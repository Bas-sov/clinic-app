import { useCallback, useEffect, useMemo, useState } from 'react';

import { api, onForcedLogout } from '@/api/client';
import { clearTokens, getTokens, setTokens, TOKENS_STORAGE_KEY } from '@/api/tokens';
import { AuthContext } from '@/auth/auth-context';

/**
 * Хранит текущего пользователя. status: 'loading' — проверяем сохранённый вход,
 * 'guest' — никто не вошёл, 'authed' — user заполнен (данные из GET /me, в т. ч. role).
 */
export default function AuthProvider({ children }) {
  // Без сохранённого входа сразу «гость»; иначе проверяем токен через GET /me.
  const [state, setState] = useState(() =>
    getTokens() ? { status: 'loading', user: null } : { status: 'guest', user: null },
  );

  const loadMe = useCallback(async () => {
    const user = await api('/me');
    setState({ status: 'authed', user });
    return user;
  }, []);

  const logout = useCallback(() => {
    clearTokens();
    setState({ status: 'guest', user: null });
  }, []);

  // При запуске: если вход сохранён — узнаём, кто это.
  useEffect(() => {
    if (!getTokens()) return undefined;
    let cancelled = false;
    api('/me')
      .then((user) => !cancelled && setState({ status: 'authed', user }))
      .catch((error) => {
        // Сохранённый вход стираем, только если его отверг сервер. Без сети (например, PWA
        // открыли в метро) токены оставляем — при следующем запуске вход восстановится.
        if (error.status === 401 || error.status === 403) clearTokens();
        if (!cancelled) setState({ status: 'guest', user: null });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Принудительный выход из клиента API и выход в другой вкладке.
  useEffect(() => {
    const unsubscribe = onForcedLogout(() => setState({ status: 'guest', user: null }));
    const onStorage = (e) => {
      if (e.key === TOKENS_STORAGE_KEY && !getTokens()) setState({ status: 'guest', user: null });
    };
    window.addEventListener('storage', onStorage);
    return () => {
      unsubscribe();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const finishLogin = useCallback(
    async (tokens, remember) => {
      setTokens(tokens, remember);
      try {
        return await loadMe();
      } catch (error) {
        // Форма покажет ошибку — значит, и вход не должен остаться сохранённым.
        clearTokens();
        throw error;
      }
    },
    [loadMe],
  );

  const value = useMemo(
    () => ({
      ...state,
      role: state.user?.role ?? null,

      requestCode: (contact) =>
        api('/auth/patient/request-code', { method: 'POST', body: { contact }, auth: false }),

      /** Верный код: { user } — вошёл, или { registrationRequired: true } — нужна анкета. */
      verifyCode: async (contact, code, remember = true) => {
        const result = await api('/auth/patient/verify-code', {
          method: 'POST',
          body: { contact, code },
          auth: false,
        });
        if (result.registration_required) return { registrationRequired: true };
        return { user: await finishLogin(result, remember) };
      },

      register: async (data, remember = true) => {
        const tokens = await api('/auth/patient/register', {
          method: 'POST',
          body: data,
          auth: false,
        });
        return finishLogin(tokens, remember);
      },

      /** role: 'doctor' | 'admin'. */
      staffLogin: async (role, email, password, remember = false) => {
        const tokens = await api(`/auth/${role}/login`, {
          method: 'POST',
          body: { email, password },
          auth: false,
        });
        return finishLogin(tokens, remember);
      },

      reloadUser: loadMe,
      logout,
    }),
    [state, finishLogin, loadMe, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
