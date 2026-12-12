import { useSyncExternalStore } from 'react';

type Listener = () => void;

const listeners = new Set<Listener>();

let droppedCount = 0;

const notify = () => listeners.forEach((listener) => listener());

export const addDroppedChanges = (count: number): void => {
  if (count > 0) {
    droppedCount += count;
    notify();
  }
};

export const dismissDroppedChanges = (): void => {
  droppedCount = 0;
  notify();
};

const subscribe = (listener: Listener): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useDroppedChanges = (): number => useSyncExternalStore(subscribe, () => droppedCount, () => 0);
