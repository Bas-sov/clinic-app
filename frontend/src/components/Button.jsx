import Spinner from '@/components/Spinner';
import styles from '@/components/Button.module.css';

/**
 * Кнопка по макету.
 * variant: main — главная тёмно-зелёная («Подтвердить»), primary, soft («Изменить запись»),
 *          outline, danger — текстовая красная («Отменить запись»).
 * as: например Link из react-router, чтобы кнопка была ссылкой.
 */
export default function Button({
  variant = 'primary',
  as: Component = 'button',
  icon: Icon,
  block = false,
  loading = false,
  disabled = false,
  className = '',
  children,
  ...props
}) {
  const classes = [styles.button, styles[variant], block && styles.block, className]
    .filter(Boolean)
    .join(' ');
  const extra =
    Component === 'button' ? { type: props.type ?? 'button', disabled: disabled || loading } : {};

  return (
    <Component className={classes} aria-busy={loading || undefined} {...props} {...extra}>
      {loading ? <Spinner size={18} /> : Icon && <Icon size={16} aria-hidden="true" />}
      <span>{children}</span>
    </Component>
  );
}
