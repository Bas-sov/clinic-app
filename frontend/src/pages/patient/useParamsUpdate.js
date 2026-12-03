import { useSearchParams } from 'react-router-dom';

/**
 * Параметры адреса + update({ key: value | null }): меняет адрес без новой записи в истории,
 * null удаляет параметр. Для выбора на экранах записи — «Назад» ведёт на прошлый экран, а не на прошлый щелчок.
 */
export function useParamsUpdate() {
  const [params, setParams] = useSearchParams();

  function update(changes) {
    const next = Object.fromEntries(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (value == null) delete next[key];
      else next[key] = value;
    });
    setParams(next, { replace: true });
  }

  return [params, update];
}
