import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/**
 * Одноразовое сообщение из navigate(..., { state: { [key]: true } }): читается один раз
 * и сразу стирается из записи истории — при возврате на экран «Назад» больше не появится.
 */
export function useFlashState(key) {
  const location = useLocation();
  const navigate = useNavigate();
  const [value] = useState(() => Boolean(location.state?.[key]));
  const present = Boolean(location.state?.[key]);

  useEffect(() => {
    if (present) {
      navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    }
  }, [present, location.pathname, location.search, navigate]);

  return value;
}
