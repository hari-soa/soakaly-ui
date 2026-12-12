import { UserFacingError } from '../../api/api_error';
import { blobToDataUrl, LOCAL_MAX_SIDE, resizeImage } from './image_tools';
import type { RecipeStore } from './recipe_store';
import { listFromRecipes } from './recipe_queries';
import type { ImageChange, Recipe, RecipeInput } from './recipe_types';

export const LOCAL_STORAGE_KEY = 'soakaly.recipes';

export const LOCAL_ID_PREFIX = 'local_';

export const isLocalId = (id: string): boolean => id.startsWith(LOCAL_ID_PREFIX);

export class StorageFullError extends UserFacingError {
  constructor() {
    super('Your device storage is full. Delete a recipe or sign in to keep more.');
    this.name = 'StorageFullError';
  }
}

export class LocalRecipeNotFoundError extends UserFacingError {
  constructor() {
    super('This recipe was not found on this device');
    this.name = 'LocalRecipeNotFoundError';
  }
}

export const readLocalRecipes = (): Recipe[] => {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as Recipe[]) : [];
  } catch {
    return [];
  }
};

export const writeLocalRecipes = (recipes: Recipe[]): void => {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(recipes));
  } catch {
    throw new StorageFullError();
  }
};

export const clearLocalRecipes = (): void => {
  try {
    window.localStorage.removeItem(LOCAL_STORAGE_KEY);
  } catch {
    return;
  }
};

const resolveImage = async (current: string | null, change: ImageChange): Promise<string | null> => {
  if (change.kind === 'keep') {
    return current;
  }
  if (change.kind === 'remove') {
    return null;
  }
  return blobToDataUrl(await resizeImage(change.file, LOCAL_MAX_SIDE, 0.75));
};

export const createLocalRecipeStore = (): RecipeStore => ({
  list: async (filters) => listFromRecipes(readLocalRecipes(), filters),

  get: async (id) => {
    const recipe = readLocalRecipes().find((entry) => entry.id === id);
    if (!recipe) {
      throw new LocalRecipeNotFoundError();
    }
    return recipe;
  },

  create: async (input: RecipeInput, image) => {
    const now = new Date().toISOString();
    const recipe: Recipe = {
      ...input,
      id: `${LOCAL_ID_PREFIX}${crypto.randomUUID()}`,
      imageUrl: await resolveImage(null, image),
      owner: null,
      isOwner: true,
      shareUrl: null,
      createdAt: now,
      updatedAt: now,
    };
    writeLocalRecipes([...readLocalRecipes(), recipe]);
    return recipe;
  },

  update: async (id, input, image) => {
    const recipes = readLocalRecipes();
    const current = recipes.find((entry) => entry.id === id);
    if (!current) {
      throw new LocalRecipeNotFoundError();
    }
    const updated: Recipe = { ...current, ...input, imageUrl: await resolveImage(current.imageUrl, image), updatedAt: new Date().toISOString() };
    writeLocalRecipes(recipes.map((entry) => (entry.id === id ? updated : entry)));
    return updated;
  },

  remove: async (id) => {
    writeLocalRecipes(readLocalRecipes().filter((entry) => entry.id !== id));
  },
});
