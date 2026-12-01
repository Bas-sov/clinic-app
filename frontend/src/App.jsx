import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, Route, Routes } from 'react-router-dom';

// Витрина компонентов подключается только в режиме разработки и не попадает в сборку.
const UiShowcase = import.meta.env.DEV ? lazy(() => import('@/dev/UiShowcase')) : null;

// Временная страница: проверяет, что фронтенд видит бэкенд. Заменим на выбор роли.
function SkeletonCheck() {
  const [state, setState] = useState({ status: 'loading' });

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/clinic`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((clinic) => setState({ status: 'ok', clinic }))
      .catch((error) => setState({ status: 'error', message: error.message }));
  }, []);

  return (
    <main style={{ padding: 24 }}>
      <h1>Эконом Клиника — каркас фронтенда</h1>
      {state.status === 'loading' && <p>Проверяем связь с сервером…</p>}
      {state.status === 'ok' && (
        <p>
          ✅ Бэкенд отвечает: {state.clinic.name}, {state.clinic.address}
        </p>
      )}
      {state.status === 'error' && <p>❌ Нет связи с бэкендом: {state.message}</p>}
      {import.meta.env.DEV && (
        <p>
          <Link to="/ui">Витрина компонентов →</Link>
        </p>
      )}
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      {UiShowcase && (
        <Route
          path="/ui/*"
          element={
            <Suspense fallback={null}>
              <UiShowcase />
            </Suspense>
          }
        />
      )}
      <Route path="*" element={<SkeletonCheck />} />
    </Routes>
  );
}
