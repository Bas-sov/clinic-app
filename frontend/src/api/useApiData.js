import { useCallback, useEffect, useState } from 'react';

/**
 * Загрузка данных для экрана.
 *   const { data, loading, error, reload } = useApiData(() => api('/doctors'), [specialtyId]);
 * deps — простые значения (числа, строки), от которых зависит запрос: поменялись — данные
 * загрузятся заново. Ответ на устаревший запрос (пользователь успел сменить фильтр) отбрасывается.
 */
export function useApiData(load, deps = []) {
  const [version, setVersion] = useState(0);
  const requestKey = `${JSON.stringify(deps)}|${version}`;
  const [result, setResult] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    let cancelled = false;
    load()
      .then((data) => !cancelled && setResult({ key: requestKey, data, error: null }))
      // При ошибке старые данные не показываем: после выхода на экране не должно остаться чужого.
      .catch((error) => !cancelled && setResult({ key: requestKey, data: null, error }));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- запрос зависит только от deps
  }, [requestKey]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const loading = result.key !== requestKey;
  return { data: result.data, error: loading ? null : result.error, loading, reload };
}
