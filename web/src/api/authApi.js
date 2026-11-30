import axios from 'axios';

export const TOKEN_KEY = 'gestopago_jwt';

const authApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/backend',
  headers: {
    'Content-Type': 'application/json',
  },
});

authApi.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

authApi.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/verify-otp');

    if (status === 401 && !isAuthEndpoint) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(
        new CustomEvent('auth:expired', {
          detail: 'Tu sesión expiró o se inició sesión en otro dispositivo.',
        })
      );
    }
    return Promise.reject(error);
  }
);

export function extraerMensajeError(error, fallback = 'Ocurrió un error inesperado.') {
  return error?.response?.data?.mensaje || error?.message || fallback;
}

export function extraerErroresCampos(error) {
  const datos = error?.response?.data?.datos;
  if (datos && typeof datos === 'object' && !Array.isArray(datos)) {
    return datos;
  }
  return null;
}

export default authApi;
