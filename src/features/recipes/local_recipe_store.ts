import { UserFacingError } from '../../api/api_error';
import { blobToDataUrl, LOCAL_MAX_SIDE, resizeImage } from './image_tools';
import type { RecipeStore } from './recipe_store';
import { PAGE_SIZE } from './recipe_store';
import type { ImageChange, Recipe, RecipeInput, RecipeSummary } from './recipe_types';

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

const toSummary = (recipe: Recipe): RecipeSummary => ({
  id: recipe.id,
  title: recipe.title,
  imageUrl: recipe.imageUrl,
  category: recipe.category,
  servings: recipe.servings,
  prepTimeMinutes: recipe.prepTimeMinutes,
  visibility: recipe.visibility,
  owner: null,
  createdAt: recipe.createdAt,
  updatedAt: recipe.updatedAt,
});

const matchesQuery = (recipe: Recipe, query: string): boolean => {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return true;
  }
  return recipe.title.toLowerCase().includes(needle) || recipe.ingredients.some((ingredient) => ingredient.name.toLowerCase().includes(needle));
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
  list: async ({ categories, query, page }) => {
    const matching = readLocalRecipes()
      .filter((recipe) => categories.length === 0 || categories.includes(recipe.category))
      .filter((recipe) => matchesQuery(recipe, query))
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
    const start = (page - 1) * PAGE_SIZE;
    return {
      data: matching.slice(start, start + PAGE_SIZE).map(toSummary),
      pagination: { page, limit: PAGE_SIZE, total: matching.length, totalPages: Math.max(1, Math.ceil(matching.length / PAGE_SIZE)) },
    };
  },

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
