import { clearTokens, getTokens, isRemembered, setTokens } from '@/api/tokens';

const BASE_URL = import.meta.env.VITE_API_URL;

/** Ошибка API в нашем формате: { status, code, message, fields }. */
export class ApiError extends Error {
  constructor(status, code, message, fields = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }

  /** Ошибка конкретного поля формы (из ответа 422), например fieldError('phone'). */
  fieldError(name) {
    return this.fields.find((f) => f.field === name)?.message;
  }
}

// Подписчики на принудительный выход (refresh не удался, учётка отключена).
const logoutListeners = new Set();

export function onForcedLogout(listener) {
  logoutListeners.add(listener);
  return () => logoutListeners.delete(listener);
}

function forceLogout() {
  clearTokens();
  logoutListeners.forEach((listener) => listener());
}

function buildUrl(path, query) {
  // База — адрес страницы: так работает и полный адрес API (разработка), и относительный /api/v1
  // (Docker-образ, где фронтенд и API отдаются с одного адреса).
  const url = new URL(BASE_URL + path, window.location.origin);
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
  });
  return url;
}

async function toApiError(response) {
  let detail = {};
  try {
    detail = (await response.json()).detail ?? {};
  } catch {
    // тело не JSON
  }
  return new ApiError(
    response.status,
    detail.code ?? 'http_error',
    detail.message ?? 'Ошибка запроса',
    detail.fields,
  );
}

async function send(path, { method = 'GET', query, body, signal, auth }) {
  const headers = {};
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  const access = auth ? getTokens()?.access : null;
  if (access) headers.Authorization = `Bearer ${access}`;

  try {
    return await fetch(buildUrl(path, query), {
      method,
      headers,
      signal,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError(0, 'network_error', 'Нет соединения с сервером');
  }
}

// Один общий refresh: если пять запросов упали одновременно, все ждут одно продление.
let refreshing = null;

function refreshTokens() {
  if (!refreshing) {
    const refresh = getTokens()?.refresh;
    refreshing = (async () => {
      if (!refresh) return false;
      const response = await send('/auth/refresh', {
        method: 'POST',
        body: { refresh_token: refresh },
        auth: false,
      });
      if (!response.ok) return false;
      const tokens = await response.json();
      const current = getTokens();
      // Пока шёл запрос, пользователь вышел — новые токены не сохраняем.
      if (!current) return false;
      // Другая вкладка уже продлила вход — просто повторим запрос с её токеном.
      if (current.refresh !== refresh) return true;
      setTokens(tokens, isRemembered());
      return true;
    })()
      .catch((error) => {
        // Нет сети — это не повод выходить: пробрасываем ошибку связи, токены не трогаем.
        if (error instanceof ApiError && error.code === 'network_error') throw error;
        return false;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

/**
 * Запрос к API. Возвращает разобранный JSON (или null для ответа без тела).
 * Параметры: method, query (параметры адреса), body (объект или FormData), signal, auth (по умолчанию true).
 */
export async function api(path, { auth = true, raw = false, ...options } = {}) {
  let response = await send(path, { ...options, auth });

  if (response.status === 401 && auth) {
    const error = await toApiError(response);
    if (error.code === 'invalid_token' && (await refreshTokens())) {
      response = await send(path, { ...options, auth });
    } else {
      forceLogout();
      throw error;
    }
    if (response.status === 401) {
      forceLogout();
      throw await toApiError(response);
    }
  }

  if (!response.ok) throw await toApiError(response);
  if (raw) return response;
  if (response.status === 204) return null;
  return response.json();
}

/** Скачать файл (PDF документа) и сохранить на устройстве. */
export async function download(path, filename) {
  const response = await api(path, { raw: true });
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
