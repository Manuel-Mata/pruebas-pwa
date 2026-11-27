import { createContext, useContext, useEffect, useState } from 'react';
import authApi, { TOKEN_KEY, extraerMensajeError } from '../api/authApi';

const PENDING_EMAIL_KEY = 'gestopago_pending_email';
const AuthContext = createContext(null);

function decodeJwtPayload(token) {
  try {
    const [, payload] = token.split('.');
    if (!payload) return null;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [pendingEmail, setPendingEmail] = useState(() => sessionStorage.getItem(PENDING_EMAIL_KEY) || '');
  const [sessionAlert, setSessionAlert] = useState('');

  useEffect(() => {
    const onExpired = (event) => {
      setToken(null);
      setSessionAlert(event.detail || 'Sesión finalizada.');
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  // Si el token venció por reloj, cerrar sesión y avisar
  useEffect(() => {
    if (!token) return;
    const p = decodeJwtPayload(token);
    if (!p || p.exp * 1000 <= Date.now()) {
      localStorage.removeItem(TOKEN_KEY);
      setToken(null);
      setSessionAlert('Tu sesión ha expirado. Inicia sesión nuevamente.');
    }
  }, [token]);

  const payload = token ? decodeJwtPayload(token) : null;
  const user = payload
    ? {
      correo: payload.sub,
      uid: payload.uid,
      cid: payload.cid,
      exp: payload.exp,
    }
    : null;

  async function login(correo, password) {
    setSessionAlert('');
    try {
      const { data } = await authApi.post('/auth/login', { correo, password });
      const normalizado = correo.trim().toLowerCase();
      sessionStorage.setItem(PENDING_EMAIL_KEY, normalizado);
      setPendingEmail(normalizado);
      return data;
    } catch (err) {
      throw new Error(extraerMensajeError(err, 'Credenciales inválidas.'));
    }
  }

  async function verifyOtp(correo, codigo) {
    setSessionAlert('');
    try {
      const { data } = await authApi.post('/auth/verify-otp', { correo, codigo });
      const jwt = data?.datos?.token || data?.token;
      if (!jwt) {
        throw new Error('El servidor no devolvió un token válido.');
      }
      localStorage.setItem(TOKEN_KEY, jwt);
      sessionStorage.removeItem(PENDING_EMAIL_KEY);
      setPendingEmail('');
      setToken(jwt);
      return data;
    } catch (err) {
      throw new Error(extraerMensajeError(err, 'El código OTP es inválido o expiró.'));
    }
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(PENDING_EMAIL_KEY);
    setPendingEmail('');
    setToken(null);
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token && user && user.exp * 1000 > Date.now()),
        pendingEmail,
        sessionAlert,
        clearSessionAlert: () => setSessionAlert(''),
        login,
        verifyOtp,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return ctx;
}
