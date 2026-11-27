import axios from 'axios';

const KEYCLOAK_BASE = import.meta.env.VITE_KEYCLOAK_URL || '/keycloak';
const BACKEND_BASE = import.meta.env.VITE_API_URL || '/backend';

const CLIENT_ID = import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'backend-service';
const CLIENT_SECRET = import.meta.env.VITE_KEYCLOAK_CLIENT_SECRET || 'local-dev-secret-backend-service';

let cachedKcToken = null;
let cachedKcExpiry = 0;

/**
 * Obtiene un access_token de Keycloak mediante Client Credentials para consumir /api/**.
 */
export async function obtenerTokenKeycloak() {
  const ahora = Date.now();
  if (cachedKcToken && ahora < cachedKcExpiry - 10_000) {
    return cachedKcToken;
  }

  const params = new URLSearchParams();
  params.append('grant_type', 'client_credentials');
  params.append('client_id', CLIENT_ID);
  params.append('client_secret', CLIENT_SECRET);

  const { data } = await axios.post(
    `${KEYCLOAK_BASE}/realms/gestopago/protocol/openid-connect/token`,
    params,
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
  );

  cachedKcToken = data.access_token;
  cachedKcExpiry = ahora + (data.expires_in || 60) * 1000;
  return cachedKcToken;
}

const apiClient = axios.create({
  baseURL: BACKEND_BASE,
});

apiClient.interceptors.request.use(async (config) => {
  const token = await obtenerTokenKeycloak();
  config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** Consulta GET /api/me protegido por Keycloak Resource Server. */
export async function verificarServicioKeycloak() {
  const { data } = await apiClient.get('/api/me');
  return data;
}

export default apiClient;
