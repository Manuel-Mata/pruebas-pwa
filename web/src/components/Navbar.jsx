import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import ConfirmDialog from './ConfirmDialog';

const ICONOS = {
  inicio: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  servicios: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  ),
  historial: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 16 14" />
    </svg>
  ),
  perfil: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  admin: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z" />
    </svg>
  ),
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [confirmando, setConfirmando] = useState(false);

  function confirmarLogout() {
    setConfirmando(false);
    logout();
    navigate('/login');
  }

  return (
    <>
      <header className="navbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '22px', flexWrap: 'wrap' }}>
          <NavLink to="/inicio" className="navbar-brand">
            <span>GestoPago</span>
            <span className={`badge badge-${user?.rol || 'USER'}`}>
              {user?.rol || 'USER'}
            </span>
          </NavLink>

          <nav className="navbar-links">
            <NavLink to="/inicio" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              {ICONOS.inicio}
              <span>Inicio</span>
            </NavLink>
            <NavLink to="/catalogo" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              {ICONOS.servicios}
              <span>Servicios</span>
            </NavLink>
            <NavLink to="/historial" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              {ICONOS.historial}
              <span>Historial</span>
            </NavLink>
            <NavLink to="/perfil" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              {ICONOS.perfil}
              <span>Perfil</span>
            </NavLink>
            {user?.isAdmin && (
              <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                {ICONOS.admin}
                <span>Panel Admin</span>
              </NavLink>
            )}
          </nav>
        </div>

        <div className="navbar-user">
          <span>{user?.correo}</span>
          <button
            type="button"
            className="btn btn-danger-outline"
            onClick={() => setConfirmando(true)}
          >
            Cerrar sesión
          </button>
        </div>
      </header>

      <ConfirmDialog
        open={confirmando}
        title="¿Cerrar sesión?"
        message="Vas a salir de tu cuenta. Tendrás que volver a iniciar sesión (con tu código OTP) para continuar."
        confirmLabel="Cerrar sesión"
        cancelLabel="Cancelar"
        danger
        onConfirm={confirmarLogout}
        onCancel={() => setConfirmando(false)}
      />
    </>
  );
}
