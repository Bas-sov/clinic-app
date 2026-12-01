import { CalendarDays, House, ScrollText, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Route, Routes, useNavigate } from 'react-router-dom';

import AppShell from '@/components/AppShell';
import Badge from '@/components/Badge';
import Button from '@/components/Button';
import Card from '@/components/Card';
import CodeInput from '@/components/CodeInput';
import ConfirmDialog from '@/components/ConfirmDialog';
import EmptyState from '@/components/EmptyState';
import ErrorMessage from '@/components/ErrorMessage';
import Notice from '@/components/Notice';
import Spinner from '@/components/Spinner';
import Tabs from '@/components/Tabs';
import TextField from '@/components/TextField';
import { useToast } from '@/components/toast-context';
import AuthCheck from '@/dev/AuthCheck';
import styles from '@/dev/UiShowcase.module.css';

// Витрина компонентов. Доступна только в режиме разработки по адресу /ui.

const MENU = [
  { to: '/ui', label: 'Главная', icon: House, end: true },
  { to: '/ui/forms', label: 'Формы', icon: CalendarDays },
  { to: '/ui/states', label: 'Состояния', icon: ScrollText },
  { to: '/ui/auth', label: 'Вход', icon: UserRound },
];

function Section({ title, children }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {children}
    </section>
  );
}

function CardsPage() {
  const [tab, setTab] = useState('upcoming');
  const [confirm, setConfirm] = useState(false);
  const toast = useToast();

  return (
    <>
      <Tabs
        label="Записи"
        value={tab}
        onChange={setTab}
        items={[
          { value: 'upcoming', label: 'Предстоящие' },
          { value: 'past', label: 'Прошедшие' },
        ]}
      />
      <Card>
        <div className={styles.row}>
          <span className={styles.muted}>Лаборатория</span>
          <Badge>Подтверждена</Badge>
        </div>
        <p className={styles.cardTitle}>Общий анализ крови</p>
        <p className={styles.date}>12 ноября 2026 · 08:30</p>
        <p className={styles.muted}>15 минут · Без первичной консультации</p>
        <Card.Divider />
        <p className={styles.place}>Эконом Клиника · кабинет 107</p>
        <p className={styles.muted}>Москва, ул. Лесная, 8</p>
        <Button variant="soft" block onClick={() => toast('Запись перенесена')}>
          Изменить запись
        </Button>
        <Button variant="danger" block onClick={() => setConfirm(true)}>
          Отменить запись
        </Button>
      </Card>
      <Notice title="Подготовьтесь к визиту">
        Не ешьте за 8–12 часов до анализа, воду пить можно. Возьмите паспорт.
      </Notice>
      <Section title="Бейджи">
        <div className={styles.wrap}>
          <Badge>Готов</Badge>
          <Badge tone="neutral">Ожидает отметки</Badge>
          <Badge tone="danger">Отменена</Badge>
        </div>
      </Section>
      <Section title="Кнопки">
        <Button variant="main" block onClick={() => toast('Не удалось сохранить', 'error')}>
          Подтвердить
        </Button>
        <div className={styles.wrap}>
          <Button>Сохранить изменения</Button>
          <Button variant="outline">Изменить фотографию</Button>
          <Button loading>Сохранение</Button>
          <Button disabled>Недоступно</Button>
        </div>
      </Section>
      <ConfirmDialog
        open={confirm}
        title="Отменить запись?"
        text="Слот освободится, и на это время смогут записаться другие пациенты."
        confirmLabel="Отменить запись"
        cancelLabel="Не отменять"
        danger
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          toast('Запись отменена');
        }}
      />
    </>
  );
}

function FormsPage() {
  const [code, setCode] = useState('482');
  return (
    <>
      <div className={styles.grid}>
        <TextField label="Фамилия" defaultValue="Иванова" />
        <TextField label="Имя" placeholder="Введите имя" />
        <TextField
          label="Специальность"
          as="select"
          defaultValue="1"
          options={[
            { value: '1', label: 'Терапевт' },
            { value: '2', label: 'Педиатр' },
          ]}
        />
        <TextField label="Телефон" defaultValue="12345" error="Неверный формат телефона" />
      </div>
      <TextField label="Образование" as="textarea" hint="Видно пациентам в профиле врача" />
      <Section title="Код из СМС">
        <CodeInput value={code} onChange={setCode} />
        <CodeInput value="000000" onChange={() => {}} error />
      </Section>
    </>
  );
}

function StatesPage() {
  return (
    <>
      <Card>
        <div className={styles.center}>
          <Spinner />
        </div>
      </Card>
      <Card>
        <EmptyState title="Записей пока нет">
          Запишитесь к врачу или на анализ на главной.
        </EmptyState>
      </Card>
      <Card>
        <ErrorMessage onRetry={() => {}}>Проверьте подключение к интернету.</ErrorMessage>
      </Card>
    </>
  );
}

export default function UiShowcase() {
  const navigate = useNavigate();
  return (
    <AppShell
      roleLabel="Пациент"
      menuTitle="Витрина"
      menu={MENU}
      userName="Смирнова Елена Андреевна"
      title="Витрина компонентов"
      subtitle="Только для разработки"
      onBack={() => navigate('/')}
    >
      <Routes>
        <Route index element={<CardsPage />} />
        <Route path="forms" element={<FormsPage />} />
        <Route path="states" element={<StatesPage />} />
        <Route path="auth" element={<AuthCheck />} />
      </Routes>
    </AppShell>
  );
}
