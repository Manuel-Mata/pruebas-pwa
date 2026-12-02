import { IconCheck, IconX } from './Icons';

export default function PasswordChecklist({ checks = [] }) {
  return (
    <ul className="pwd-checklist" aria-label="Requisitos de contraseña">
      {checks.map((item) => (
        <li key={item.id} className={item.met ? 'pwd-check-met' : 'pwd-check-pending'}>
          <span className="pwd-check-icon" aria-hidden="true">
            {item.met ? <IconCheck size={13} /> : <IconX size={13} />}
          </span>
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  );
}
