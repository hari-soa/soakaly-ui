import type { Me } from '../../api/types';
import type { Recipe } from '../recipes/recipe_types';

export const RECIPES_KEY = 'soakaly.offline.recipes';
export const ME_KEY = 'soakaly.offline.me';
export const RESPONSES_KEY = 'soakaly.offline.responses';
export const QUEUE_KEY = 'soakaly.offline.queue';
export const ALIASES_KEY = 'soakaly.offline.aliases';
export const IMAGE_CACHE_NAME = 'soakaly-images-v1';

const readJson = <T>(key: string, fallback: T): T => {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const writeJson = (key: string, value: unknown): void => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return;
  }
};

export const readCachedRecipes = (): Recipe[] => {
  const stored = readJson<unknown>(RECIPES_KEY, []);
  return Array.isArray(stored) ? (stored as Recipe[]) : [];
};

export const writeCachedRecipes = (recipes: Recipe[]): void => writeJson(RECIPES_KEY, recipes);

export const upsertCachedRecipe = (recipe: Recipe): void => {
  writeCachedRecipes([...readCachedRecipes().filter((entry) => entry.id !== recipe.id), recipe]);
};

export const removeCachedRecipe = (id: string): void => {
  writeCachedRecipes(readCachedRecipes().filter((entry) => entry.id !== id));
};

export const readCachedMe = (): Me | null => readJson<Me | null>(ME_KEY, null);

export const writeCachedMe = (me: Me): void => writeJson(ME_KEY, me);

export const readCachedResponse = (key: string): unknown => readJson<Record<string, unknown>>(RESPONSES_KEY, {})[key];

export const writeCachedResponse = (key: string, value: unknown): void => {
  writeJson(RESPONSES_KEY, { ...readJson<Record<string, unknown>>(RESPONSES_KEY, {}), [key]: value });
};

export const readAliases = (): Record<string, string> => readJson<Record<string, string>>(ALIASES_KEY, {});

export const writeAlias = (temporaryId: string, realId: string): void => writeJson(ALIASES_KEY, { ...readAliases(), [temporaryId]: realId });

export const readStoredQueue = (): unknown => readJson<unknown>(QUEUE_KEY, []);

export const writeStoredQueue = (queue: unknown): void => window.localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));

export const clearOfflineData = (): void => {
  try {
    [RECIPES_KEY, ME_KEY, RESPONSES_KEY, QUEUE_KEY, ALIASES_KEY].forEach((key) => window.localStorage.removeItem(key));
  } catch {
    return;
  }
  if ('caches' in window) {
    window.caches.delete(IMAGE_CACHE_NAME).catch(() => undefined);
  }
};
