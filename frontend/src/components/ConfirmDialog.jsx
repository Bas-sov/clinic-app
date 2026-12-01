import { useEffect, useRef } from 'react';

import Button from '@/components/Button';
import styles from '@/components/ConfirmDialog.module.css';

/**
 * Окно подтверждения: «Отменить запись?», «Отключить врача?».
 * Встроенный <dialog>: сам держит фокус внутри окна и закрывается по Esc.
 * children — дополнительное содержимое, например поле «Причина отмены».
 */
export default function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel = 'Подтвердить',
  cancelLabel = 'Отмена',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
  children,
}) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!loading) onCancel();
      }}
    >
      <h2 className={styles.title}>{title}</h2>
      {text && <p className={styles.text}>{text}</p>}
      {children}
      <div className={styles.actions}>
        <Button variant="outline" onClick={onCancel} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button
          variant="primary"
          className={danger ? styles.dangerButton : ''}
          onClick={onConfirm}
          loading={loading}
        >
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
