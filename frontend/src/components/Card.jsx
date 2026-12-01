import styles from '@/components/Card.module.css';

/** Белая карточка с рамкой. Внутренние блоки отделяются <Card.Divider />. */
export default function Card({ as: Component = 'div', className = '', children, ...props }) {
  return (
    <Component className={[styles.card, className].filter(Boolean).join(' ')} {...props}>
      {children}
    </Component>
  );
}

Card.Divider = function CardDivider() {
  return <hr className={styles.divider} />;
};
