import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import authApi from '../api/authApi';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) return;
    // Verificación temprana: si el token ya no está activo en BD, el interceptor
    // (401) limpia la sesión y redirige. Endpoint ligero y protegido.
    authApi.get('/compras/historial').catch(() => {});
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}
