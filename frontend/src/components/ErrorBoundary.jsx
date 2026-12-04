import { CircleAlert, Home, RotateCw } from 'lucide-react';
import { Component } from 'react';

import Button from '@/components/Button';
import styles from '@/components/ErrorBoundary.module.css';

/**
 * Ошибка отрисовки на любой странице → понятный экран вместо белого.
 * resetKey — адрес страницы: при переходе на другой адрес экран ошибки сам сбрасывается.
 */
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error(error, info.componentStack);
  }

  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className={styles.screen} role="alert">
        <CircleAlert size={40} className={styles.icon} aria-hidden="true" />
        <h1 className={styles.title}>Что-то пошло не так</h1>
        <p className={styles.text}>
          Страница не смогла открыться. Обновите её — обычно это помогает. Если ошибка повторяется,
          вернитесь на главную.
        </p>
        <div className={styles.actions}>
          <Button variant="main" icon={RotateCw} onClick={() => window.location.reload()}>
            Обновить страницу
          </Button>
          {/* Полная загрузка, а не переход внутри приложения: сбрасывает испорченное состояние. */}
          <Button variant="outline" icon={Home} onClick={() => window.location.assign('/')}>
            На главную
          </Button>
        </div>
      </main>
    );
  }
}
