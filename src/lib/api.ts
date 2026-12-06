import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

export interface ApiEnvelope<T = unknown> {
  success: boolean;
  data: T;
  message: string;
  errors: { field: string; message: string }[] | null;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'admin' | 'manager' | 'employee';
  employeeCode?: string;
  designation?: string;
  photo?: { url?: string };
  mustChangePassword?: boolean;
}

const baseURL =
  import.meta.env.VITE_API_BASE ||
  (import.meta.env.PROD ? 'https://glam-backend-1g6hhc2kk-printlisto.vercel.app/api' : '/api');

export const api = axios.create({ baseURL, withCredentials: true, timeout: 20000 });

// Access token lives in memory only (refresh token is an httpOnly cookie)
let accessToken: string | null = null;
let onAuthFailure: (() => void) | null = null;

export const setAccessToken = (t: string | null) => {
  accessToken = t;
};
export const setAuthFailureHandler = (fn: () => void) => {
  onAuthFailure = fn;
};

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

let refreshing: Promise<string> | null = null;

/** Single shared refresh call so parallel 401s don't each rotate the cookie. */
export function refreshAccessToken(): Promise<string> {
  if (!refreshing) {
    refreshing = axios
      .post<ApiEnvelope<{ accessToken: string; user: AuthUser }>>(`${baseURL}/auth/refresh`, null, {
        withCredentials: true,
      })
      .then((res) => {
        accessToken = res.data.data.accessToken;
        return accessToken;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

api.interceptors.response.use(
  (r) => r,
  async (error: AxiosError<ApiEnvelope>) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const url = original?.url || '';
    const isAuthCall = /\/auth\/(login|refresh|logout|forgot-password|reset-password)/.test(url);

    if (error.response?.status === 401 && original && !original._retry && !isAuthCall) {
      original._retry = true;
      try {
        const token = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      } catch {
        accessToken = null;
        onAuthFailure?.();
      }
    }
    return Promise.reject(error);
  }
);

/** Pulls a human message out of any API/axios error. */
export function errorMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError<ApiEnvelope>(err)) {
    return err.response?.data?.message || (err.code === 'ERR_NETWORK' ? 'Cannot reach the server' : fallback);
  }
  return err instanceof Error ? err.message : fallback;
}
