import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
        <NavLink to="/catalogo" className="navbar-brand">
          <span>GestoPago</span>
          <span className={`badge badge-${user?.rol || 'USER'}`}>
            {user?.rol || 'USER'}
          </span>
        </NavLink>

        <nav className="navbar-links">
          <NavLink
            to="/catalogo"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Catálogo
          </NavLink>
          <NavLink
            to="/historial"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Historial
          </NavLink>
          <NavLink
            to="/perfil"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            Mi Perfil
          </NavLink>
          {user?.isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Panel Admin
            </NavLink>
          )}
        </nav>
      </div>

      <div className="navbar-user">
        <span>{user?.correo}</span>
        <button type="button" className="btn btn-danger-outline" onClick={handleLogout}>
          Cerrar sesión
        </button>
      </div>
    </header>
  );
}
