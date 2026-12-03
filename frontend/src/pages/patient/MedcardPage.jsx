import { CalendarCheck, FileText, FlaskConical, Pill, ShieldCheck } from 'lucide-react';

import NavTile from '@/pages/patient/components/NavTile';
import PatientLayout from '@/pages/patient/Layout';

// Адреса разделов — /patient/medcard/..., чтобы пункт «Медкарта» в меню подсвечивался и в них.
const MEDCARD_SECTIONS = [
  {
    path: 'appointments',
    title: 'Мои записи',
    text: 'Предстоящие и прошедшие приёмы',
    icon: CalendarCheck,
  },
  {
    path: 'analyses',
    title: 'Анализы',
    text: 'Результаты и статус готовности',
    icon: FlaskConical,
  },
  { path: 'sick-leaves', title: 'Больничные', text: 'Листы нетрудоспособности', icon: FileText },
  { path: 'certificates', title: 'Справки', text: 'Справки от врачей', icon: ShieldCheck },
  { path: 'prescriptions', title: 'Рецепты', text: 'Назначенные препараты', icon: Pill },
];

/** Медкарта: разделы с записями и документами. */
export default function MedcardPage() {
  return (
    <PatientLayout title="Медицинская карта" subtitle="Записи и документы">
      {MEDCARD_SECTIONS.map(({ path, title, text, icon }) => (
        <NavTile key={path} to={`/patient/medcard/${path}`} icon={icon} title={title} text={text} />
      ))}
    </PatientLayout>
  );
}
