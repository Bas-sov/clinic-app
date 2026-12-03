import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

import Card from '@/components/Card';
import styles from '@/pages/patient/components/NavTile.module.css';

/** Плитка-ссылка: иконка в кружке, заголовок, подпись и стрелка. Главная и медкарта. */
export default function NavTile({ to, icon: Icon, title, text }) {
  return (
    <Card as={Link} to={to} className={styles.tile}>
      <span className={styles.icon} aria-hidden="true">
        <Icon size={20} />
      </span>
      <span className={styles.body}>
        <span className={styles.title}>{title}</span>
        {text && <span className={styles.text}>{text}</span>}
      </span>
      <ChevronRight className={styles.chevron} size={18} aria-hidden="true" />
    </Card>
  );
}
