import { createContext, useContext } from 'react';

export const ToastContext = createContext(null);

/** Показать короткое сообщение: const toast = useToast(); toast('Запись создана'). */
export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast работает только внутри <ToastProvider>');
  return show;
}
