import { NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const ICONOS = {
  inicio: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  servicios: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  ),
  historial: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 16 14" />
    </svg>
  ),
  perfil: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  admin: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z" />
    </svg>
  ),
};

export default function Sidebar() {
  const { user } = useAuth();

  return (
    <aside className="sidebar">
      <nav className="sidebar-nav">
        <NavLink
          to="/inicio"
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
        >
          {ICONOS.inicio}
          <span>Inicio</span>
        </NavLink>
        <NavLink
          to="/catalogo"
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
        >
          {ICONOS.servicios}
          <span>Servicios</span>
        </NavLink>
        <NavLink
          to="/historial"
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
        >
          {ICONOS.historial}
          <span>Historial</span>
        </NavLink>
        <NavLink
          to="/perfil"
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
        >
          {ICONOS.perfil}
          <span>Perfil</span>
        </NavLink>
        {user?.isAdmin && (
          <NavLink
            to="/admin"
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            {ICONOS.admin}
            <span>Panel Admin</span>
          </NavLink>
        )}
      </nav>
    </aside>
  );
}
