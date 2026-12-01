import styles from '@/components/Tabs.module.css';

/** Переключатель вкладок: «Предстоящие / Прошедшие», «СМС / Электронная почта». */
export default function Tabs({ items, value, onChange, label }) {
  return (
    <div className={styles.tabs} role="tablist" aria-label={label}>
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          role="tab"
          aria-selected={item.value === value}
          className={[styles.tab, item.value === value && styles.active].filter(Boolean).join(' ')}
          onClick={() => onChange(item.value)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
