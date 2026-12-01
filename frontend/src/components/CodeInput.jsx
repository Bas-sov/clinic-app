import { useRef, useState } from 'react';

import styles from '@/components/CodeInput.module.css';

/**
 * Ввод кода из 6 цифр. Внутри одно настоящее поле, клетки только рисуют его значение:
 * так работают вставка кода целиком и автоподстановка кода из SMS на телефоне.
 */
export default function CodeInput({
  value,
  onChange,
  length = 6,
  error = false,
  autoFocus = false,
  label = 'Код',
}) {
  const inputRef = useRef(null);
  const [focused, setFocused] = useState(false);
  const digits = value.split('');
  const active = Math.min(value.length, length - 1);

  return (
    <div className={styles.wrap} onClick={() => inputRef.current?.focus()}>
      <input
        ref={inputRef}
        className={styles.input}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, length))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus={autoFocus}
        maxLength={length}
        aria-label={label}
        aria-invalid={error || undefined}
      />
      {Array.from({ length }, (_, i) => (
        <div
          key={i}
          className={[
            styles.cell,
            focused && i === active && styles.active,
            error && styles.invalid,
          ]
            .filter(Boolean)
            .join(' ')}
          aria-hidden="true"
        >
          {digits[i] ?? ''}
        </div>
      ))}
    </div>
  );
}
