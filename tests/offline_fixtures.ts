import { vi } from 'vitest';
import type { RecipeStore } from '../src/features/recipes/recipe_store';
import type { Recipe } from '../src/features/recipes/recipe_types';

export const OWNER = { id: '11111111-1111-1111-1111-111111111111', username: 'marie', profileName: 'Marie Cooks', avatarUrl: null, isFollowing: false };

export const buildRecipe = (id: string, title: string, overrides: Partial<Recipe> = {}): Recipe => ({
  id,
  title,
  imageUrl: null,
  category: 'pastry',
  servings: 4,
  prepTimeMinutes: 30,
  visibility: 'private',
  owner: OWNER,
  createdAt: `2026-02-0${id.length}T00:00:00.000Z`,
  updatedAt: '2026-02-01T00:00:00.000Z',
  ingredients: [{ name: 'Flour', quantity: '200 g' }],
  steps: ['Mix.', 'Bake.'],
  sourceUrl: null,
  isOwner: true,
  shareUrl: null,
  ...overrides,
});

export const setOnline = (online: boolean) => {
  vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(online);
  window.dispatchEvent(new Event(online ? 'online' : 'offline'));
};

export const buildRemoteStore = (overrides: Partial<RecipeStore> = {}): RecipeStore => ({
  list: vi.fn(),
  get: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  ...overrides,
});
