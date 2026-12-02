import { createContext, useContext, useEffect, useRef, useState } from 'react';
import authApi, { TOKEN_KEY, extraerMensajeError } from '../api/authApi';

const PENDING_EMAIL_KEY = 'gestopago_pending_email';
const PENDING_METODO_KEY = 'gestopago_pending_metodo';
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
  const [pendingMetodo, setPendingMetodo] = useState(() => sessionStorage.getItem(PENDING_METODO_KEY) || 'EMAIL');
  const [sessionAlert, setSessionAlert] = useState('');
  // Mantiene en memoria efímera la contraseña solo entre Paso 1 y Paso 2 para permitir reenviar OTP
  const transientPasswordRef = useRef('');

  useEffect(() => {
    const onExpired = (event) => {
      setToken(null);
      setSessionAlert(event.detail || 'Sesión finalizada.');
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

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
  const rol = payload?.rol || 'USER';
  const user = payload
    ? {
        correo: payload.sub,
        uid: payload.uid,
        cid: payload.cid,
        rol,
        isAdmin: rol === 'ADMIN',
        exp: payload.exp,
      }
    : null;

  async function login(correo, password) {
    setSessionAlert('');
    try {
      const normalizado = correo.trim().toLowerCase();
      const { data } = await authApi.post('/auth/login', { correo: normalizado, password });
      sessionStorage.setItem(PENDING_EMAIL_KEY, normalizado);
      setPendingEmail(normalizado);
      const metodo = data?.datos?.metodo || data?.metodo || 'EMAIL';
      sessionStorage.setItem(PENDING_METODO_KEY, metodo);
      setPendingMetodo(metodo);
      transientPasswordRef.current = password;
      return data;
    } catch (err) {
      throw new Error(extraerMensajeError(err, 'Credenciales inválidas.'));
    }
  }

  async function resendOtp() {
    if (!pendingEmail || !transientPasswordRef.current) {
      throw new Error('Vuelve a iniciar sesión para solicitar un nuevo código.');
    }
    const { data } = await authApi.post('/auth/login', {
      correo: pendingEmail,
      password: transientPasswordRef.current,
    });
    return data;
  }

  async function verifyOtp(correo, codigo) {
    setSessionAlert('');
    try {
      const { data } = await authApi.post('/auth/verify-otp', { correo: correo.trim().toLowerCase(), codigo });
      const jwt = data?.datos?.token || data?.token;
      if (!jwt) {
        throw new Error('El servidor no devolvió un token válido.');
      }
      localStorage.setItem(TOKEN_KEY, jwt);
      sessionStorage.removeItem(PENDING_EMAIL_KEY);
      sessionStorage.removeItem(PENDING_METODO_KEY);
      transientPasswordRef.current = '';
      setPendingEmail('');
      setPendingMetodo('EMAIL');
      setToken(jwt);
      return data;
    } catch (err) {
      throw new Error(extraerMensajeError(err, 'El código OTP es inválido o expiró.'));
    }
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(PENDING_EMAIL_KEY);
    transientPasswordRef.current = '';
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
        pendingMetodo,
        canResendOtp: Boolean(pendingEmail && transientPasswordRef.current),
        sessionAlert,
        clearSessionAlert: () => setSessionAlert(''),
        login,
        resendOtp,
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
