import { ChevronDown } from 'lucide-react';
import { useId } from 'react';

import styles from '@/components/TextField.module.css';

/**
 * Поле с подписью, подсказкой и ошибкой.
 * as: 'input' (по умолчанию), 'select' — выпадающий список (options = [{ value, label }]), 'textarea'.
 */
export default function TextField({
  label,
  hint,
  error,
  as = 'input',
  options = [],
  placeholder,
  className = '',
  ...props
}) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const common = {
    id,
    className: [styles.control, error && styles.invalid].filter(Boolean).join(' '),
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
    ...props,
  };

  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      {label && (
        <label className={styles.label} htmlFor={id}>
          {label}
        </label>
      )}
      {as === 'select' ? (
        <div className={styles.selectWrap}>
          <select {...common}>
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <ChevronDown className={styles.chevron} size={18} aria-hidden="true" />
        </div>
      ) : as === 'textarea' ? (
        <textarea rows={3} placeholder={placeholder} {...common} />
      ) : (
        <input placeholder={placeholder} {...common} />
      )}
      {error ? (
        <p id={`${id}-error`} className={styles.error} role="alert">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className={styles.hint}>
            {hint}
          </p>
        )
      )}
    </div>
  );
}
