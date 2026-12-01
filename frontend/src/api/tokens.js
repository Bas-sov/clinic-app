// Хранение токенов. «Запомнить меня» → localStorage (переживает закрытие браузера),
// иначе sessionStorage (стирается при закрытии — для общих компьютеров клиники).

const KEY = 'econom-clinic.tokens';

function read(storage) {
  try {
    const raw = storage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getTokens() {
  return read(sessionStorage) ?? read(localStorage);
}

export function isRemembered() {
  return read(localStorage) !== null;
}

export function setTokens(tokens, remember) {
  const target = remember ? localStorage : sessionStorage;
  const other = remember ? sessionStorage : localStorage;
  try {
    other.removeItem(KEY);
    target.setItem(
      KEY,
      JSON.stringify({ access: tokens.access_token, refresh: tokens.refresh_token }),
    );
  } catch {
    // Хранилище недоступно (приватный режим) — вход будет работать до перезагрузки страницы.
  }
}

export function clearTokens() {
  try {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
  } catch {
    // ничего: хранилище недоступно
  }
}

export const TOKENS_STORAGE_KEY = KEY;
