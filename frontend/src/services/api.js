import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';
export const BACKEND_ORIGIN = import.meta.env.VITE_BACKEND_ORIGIN || 'http://localhost:3000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'x-utb-portal': 'student',
  },
  timeout: 15000,
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'Terjadi kesalahan saat menghubungi server perpustakaan.';
    const err = new Error(message);
    err.status = error?.response?.status;
    err.errors = error?.response?.data?.errors;
    return Promise.reject(err);
  }
);

/**
 * Resolve URL gambar cover (mendukung URL eksternal https:// maupun /uploads/xxx dari backend Next.js)
 */
export function resolveCoverUrl(url) {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return `${BACKEND_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

export default api;
