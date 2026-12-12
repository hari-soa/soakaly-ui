import { useSyncExternalStore } from 'react';
import type { RecipeInput } from '../recipes/recipe_types';
import { StorageFullError } from '../recipes/local_recipe_store';
import { readStoredQueue, writeStoredQueue } from './offline_storage';

export type QueuedImage = { kind: 'keep' } | { kind: 'remove' } | { kind: 'replace'; dataUrl: string };

export type QueuedOperation =
  | { kind: 'create'; tempId: string; input: RecipeInput; image: string | null; queuedAt: string }
  | { kind: 'update'; id: string; input: RecipeInput; image: QueuedImage; queuedAt: string }
  | { kind: 'delete'; id: string; queuedAt: string };

type Listener = () => void;

const listeners = new Set<Listener>();

export const readQueue = (): QueuedOperation[] => {
  try {
    const stored = readStoredQueue();
    return Array.isArray(stored) ? (stored as QueuedOperation[]) : [];
  } catch {
    return [];
  }
};

export const writeQueue = (queue: QueuedOperation[]): void => {
  try {
    writeStoredQueue(queue);
  } catch {
    throw new StorageFullError();
  }
  listeners.forEach((listener) => listener());
};

export const hasQueuedOperations = (): boolean => readQueue().length > 0;

export const notifyQueueChanged = (): void => listeners.forEach((listener) => listener());

export const subscribeToQueue = (listener: Listener): (() => void) => {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
};

export const usePendingCount = (): number => useSyncExternalStore(subscribeToQueue, () => readQueue().length, () => 0);
