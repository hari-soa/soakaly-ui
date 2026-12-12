import { useSyncExternalStore } from 'react';

export const isOnline = (): boolean => navigator.onLine !== false;

const subscribe = (listener: () => void): (() => void) => {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
};

export const useOnlineStatus = (): boolean => useSyncExternalStore(subscribe, isOnline, () => true);
