import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

import { authService } from '@/shared/services/AuthService';
import {
  getStorageAccessToken,
  getStorageProfile,
  removeStorageProfile,
  removeStorageTokens,
  saveSession,
} from '@/shared/services/AuthTokenService';
import { isTokenExpired } from '@/shared/lib/utils';

export const $api = axios.create({ baseURL: '/api/v1', withCredentials: true });

let pending: Promise<void> | undefined;
let lastRefresh = 0;

// The API rotates its HttpOnly cookie. All callers must share the same request.
function refreshSession() {
  pending ??= authService
    .refresh()
    .then(() => {
      lastRefresh = Date.now();
    })
    .catch((error) => {
      removeStorageProfile();
      removeStorageTokens();
      window.dispatchEvent(new Event('gml:logout'));
      throw error;
    })
    .finally(() => {
      pending = undefined;
    });
  return pending;
}

export async function restoreSession(): Promise<boolean> {
  const token = getStorageAccessToken();
  if (token && !isTokenExpired(token)) {
    if (!getStorageProfile()?.sub) saveSession(token);
    return true;
  }
  try {
    await refreshSession();
    return true;
  } catch {
    return false;
  }
}

const isAuth = (url?: string) => /\/users\/(signin|signup|refresh|logout)$/.test(url ?? '');

$api.interceptors.request.use(async (request) => {
  const token = getStorageAccessToken();
  if (
    !isAuth(request.url) &&
    token &&
    isTokenExpired(token, 60) &&
    (isTokenExpired(token) || Date.now() - lastRefresh > 30000)
  ) {
    await refreshSession();
  }
  const current = getStorageAccessToken();
  if (current && !isAuth(request.url)) request.headers.set('Authorization', 'Bearer ' + current);
  return request;
});

$api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const request = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    if (error.response?.status !== 401 || !request || request._retry || isAuth(request.url)) {
      throw error;
    }
    request._retry = true;
    const token = getStorageAccessToken();
    if (!token || request.headers.get('Authorization') === 'Bearer ' + token) {
      await refreshSession();
    }
    return $api.request(request);
  },
);
