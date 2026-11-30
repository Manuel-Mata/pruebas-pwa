export default function PasswordChecklist({ checks = [] }) {
  return (
    <ul className="pwd-checklist" aria-label="Requisitos de contraseña">
      {checks.map((item) => (
        <li key={item.id} className={item.met ? 'pwd-check-met' : 'pwd-check-pending'}>
          <span className="pwd-check-icon" aria-hidden="true">
            {item.met ? '✓' : '✗'}
          </span>
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  );
}
