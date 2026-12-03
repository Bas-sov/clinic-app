import { useLocation, useNavigate } from 'react-router-dom';

/** «Назад» по истории, а если страницу открыли по прямой ссылке — на fallback, а не прочь из приложения. */
export function useGoBack(fallback) {
  const navigate = useNavigate();
  const location = useLocation();
  return () => (location.key === 'default' ? navigate(fallback) : navigate(-1));
}
