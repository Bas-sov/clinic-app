import { useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';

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
    <main style={{ fontFamily: 'sans-serif', padding: 24 }}>
      <h1>Эконом Клиника — каркас фронтенда</h1>
      {state.status === 'loading' && <p>Проверяем связь с сервером…</p>}
      {state.status === 'ok' && (
        <p>
          ✅ Бэкенд отвечает: {state.clinic.name}, {state.clinic.address}
        </p>
      )}
      {state.status === 'error' && <p>❌ Нет связи с бэкендом: {state.message}</p>}
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="*" element={<SkeletonCheck />} />
    </Routes>
  );
}
