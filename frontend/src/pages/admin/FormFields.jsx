import TextField from '@/components/TextField';
import styles from '@/pages/admin/Directory.module.css';
import { todayISO } from '@/utils/format';

/** Поля врача — общие для добавления и изменения. form — результат useCreateForm. */
export function DoctorFields({ form, specialties, edit = false }) {
  return (
    <>
      <div className={styles.pair}>
        <TextField label="Фамилия" maxLength={100} {...form.field('last_name')} />
        <TextField label="Имя" maxLength={100} {...form.field('first_name')} />
      </div>
      <TextField
        label="Отчество"
        hint="Необязательно"
        maxLength={100}
        {...form.field('middle_name')}
      />
      <TextField
        as="select"
        label="Специальность"
        placeholder={specialties.loading ? 'Загрузка…' : 'Выберите специальность'}
        hint={edit ? 'Сменить можно, только если у врача нет будущих записей' : null}
        options={(specialties.data ?? []).map((s) => ({ value: String(s.id), label: s.name }))}
        {...form.field('specialty_id')}
      />
      <div className={styles.pair}>
        <TextField
          label="Кабинет"
          hint={
            edit
              ? 'Для новых слотов. В уже созданных кабинет не изменится'
              : 'Подставится при создании слотов'
          }
          maxLength={20}
          {...form.field('cabinet')}
        />
        <TextField
          label="Стаж, лет"
          inputMode="numeric"
          hint="Необязательно"
          maxLength={2}
          {...form.field('experience_years')}
        />
      </div>
      <div className={styles.pair}>
        <TextField
          label="Телефон"
          type="tel"
          placeholder="+7 900 000-00-00"
          maxLength={20}
          {...form.field('phone')}
        />
        <TextField
          label="Email (логин)"
          type="email"
          hint={edit ? 'После смены врач входит с новым email' : 'Логин для входа врача'}
          maxLength={255}
          {...form.field('email')}
        />
      </div>
      <TextField
        as="textarea"
        label="Об образовании"
        hint="Необязательно. Пациент видит это в профиле врача при записи"
        {...form.field('education')}
      />
    </>
  );
}

const CATEGORY_OPTIONS = [
  { value: 'consultation', label: 'Приём врача' },
  { value: 'analysis', label: 'Анализ' },
  { value: 'procedure', label: 'Процедура' },
];

/**
 * Поля услуги. specialties — специальности, у которых ещё нет приёма (только для добавления).
 * При изменении вид и специальность показываются, но не меняются — так устроен сервер.
 */
export function ServiceFields({ form, specialties, edit = false }) {
  const consultation = form.values.category === 'consultation';
  return (
    <>
      <TextField
        as="select"
        label="Вид услуги"
        placeholder="Выберите вид"
        options={CATEGORY_OPTIONS}
        disabled={edit}
        hint={edit ? 'Вид после создания не меняется' : null}
        {...form.field('category')}
      />
      {consultation && (
        <TextField
          as="select"
          label="Специальность"
          placeholder={
            specialties.loading
              ? 'Загрузка…'
              : specialties.data?.length
                ? 'Выберите специальность'
                : 'У всех специальностей уже есть приём'
          }
          options={(specialties.data ?? []).map((s) => ({ value: String(s.id), label: s.name }))}
          disabled={edit}
          hint={
            edit
              ? 'Специальность после создания не меняется'
              : 'Показаны специальности, у которых ещё нет приёма'
          }
          {...form.field('specialty_id')}
        />
      )}
      <TextField
        label="Название"
        placeholder={consultation ? 'Например, «Приём кардиолога»' : null}
        maxLength={255}
        {...form.field('name')}
      />
      <div className={styles.pair}>
        <TextField label="Цена, ₽" inputMode="decimal" {...form.field('price')} />
        <TextField
          label="Длительность, минут"
          inputMode="numeric"
          maxLength={3}
          {...form.field('duration_minutes')}
        />
      </div>
      <TextField
        as="textarea"
        label="Памятка о подготовке"
        hint="Необязательно. Пациент видит её при записи"
        {...form.field('preparation')}
      />
      <label className={styles.toggle}>
        <input
          type="checkbox"
          checked={form.values.is_visible}
          onChange={(e) => form.set('is_visible', e.target.checked)}
        />
        Видна пациентам
      </label>
      {consultation && (
        <p className={styles.muted}>
          Если скрыть приём, к врачам этой специальности нельзя будет записаться.
        </p>
      )}
    </>
  );
}

/** Поля пациента — общие для добавления и изменения. */
export function PatientFields({ form }) {
  return (
    <>
      <div className={styles.pair}>
        <TextField label="Фамилия" maxLength={100} {...form.field('last_name')} />
        <TextField label="Имя" maxLength={100} {...form.field('first_name')} />
      </div>
      <div className={styles.pair}>
        <TextField
          label="Отчество"
          hint="Необязательно"
          maxLength={100}
          {...form.field('middle_name')}
        />
        <TextField
          label="Дата рождения"
          type="date"
          max={todayISO()}
          hint="Необязательно"
          {...form.field('birth_date')}
        />
      </div>
      <div className={styles.pair}>
        <TextField
          label="Телефон"
          type="tel"
          placeholder="+7 900 000-00-00"
          maxLength={20}
          {...form.field('phone', ['email'])}
        />
        <TextField label="Email" type="email" maxLength={255} {...form.field('email', ['phone'])} />
      </div>
      <p className={styles.muted}>
        Нужен телефон или email: на них пациент получает код для входа.
      </p>
    </>
  );
}
