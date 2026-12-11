const TOKEN_KEY = 'soakaly.token';

type Listener = () => void;

const listeners = new Set<Listener>();

const notify = () => listeners.forEach((listener) => listener());

export const readToken = (): string | null => {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const saveToken = (token: string): void => {
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
  } catch {
    return;
  }
  notify();
};

export const clearToken = (): void => {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    return;
  }
  notify();
};

export const subscribeToToken = (listener: Listener): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
