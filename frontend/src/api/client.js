import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

export function buildWsBaseUrl(apiBaseUrl = API_BASE_URL, explicitWsBaseUrl = import.meta.env.VITE_WS_BASE_URL) {
  if (explicitWsBaseUrl) {
    return explicitWsBaseUrl.replace(/\/+$/, '');
  }
  const normalizedApi = apiBaseUrl.replace(/\/+$/, '');
  if (/^https?:\/\//i.test(normalizedApi)) {
    return normalizedApi.replace(/^http/i, 'ws');
  }
  if (typeof window !== 'undefined' && window.location?.host) {
    const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const path = normalizedApi.startsWith('/') ? normalizedApi : `/${normalizedApi}`;
    return `${wsProto}//${window.location.host}${path}`;
  }
  return 'ws://localhost:8000/api/v1';
}

export const WS_BASE_URL = buildWsBaseUrl();

export function resolveImageUrl(url) {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${BACKEND_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('findback_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original?._retry) {
      const refreshToken = localStorage.getItem('findback_refresh_token');
      if (refreshToken && !original.url?.includes('/auth/login')) {
        original._retry = true;
        try {
          const { data } = await axios.post(`${API_BASE_URL}/auth/refresh`, {
            refresh_token: refreshToken,
          });
          localStorage.setItem('findback_access_token', data.access_token);
          localStorage.setItem('findback_refresh_token', data.refresh_token);
          original.headers.Authorization = `Bearer ${data.access_token}`;
          return apiClient(original);
        } catch {
          localStorage.removeItem('findback_access_token');
          localStorage.removeItem('findback_refresh_token');
        }
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
