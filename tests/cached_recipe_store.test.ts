import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api/api_error';
import { createCachedRecipeStore } from '../src/features/recipes/cached_recipe_store';
import { KEEP_IMAGE } from '../src/features/recipes/recipe_types';
import { readCachedRecipes, writeCachedRecipes } from '../src/features/offline/offline_storage';
import { buildRecipe, buildRemoteStore } from './offline_fixtures';

const NETWORK = new ApiError(0, 'NETWORK', 'The server could not be reached');
const INPUT = { title: 'Soup', category: 'meal', servings: null, prepTimeMinutes: null, ingredients: [], steps: [], sourceUrl: null, visibility: 'private' as const };

afterEach(() => {
  vi.restoreAllMocks();
});

describe('cached recipe store while online', () => {
  it('answers lists from the server', async () => {
    const page = { data: [], pagination: { page: 1, limit: 12, total: 0, totalPages: 1 } };
    const remote = buildRemoteStore({ list: vi.fn(async () => page) });
    expect(await createCachedRecipeStore(remote, () => true).list({ categories: [], query: '', page: 1 })).toBe(page);
  });

  it('keeps a copy of every recipe of the owner it reads', async () => {
    const recipe = buildRecipe('r1', 'Tart');
    const store = createCachedRecipeStore(buildRemoteStore({ get: vi.fn(async () => recipe) }), () => true);
    await store.get('r1');
    expect(readCachedRecipes()).toEqual([recipe]);
  });

  it('does not keep recipes of other cooks', async () => {
    const store = createCachedRecipeStore(buildRemoteStore({ get: vi.fn(async () => buildRecipe('r2', 'Cake', { isOwner: false })) }), () => true);
    await store.get('r2');
    expect(readCachedRecipes()).toEqual([]);
  });

  it('keeps the copy up to date after a change or a deletion', async () => {
    const created = buildRecipe('r1', 'Soup');
    const updated = buildRecipe('r1', 'Better soup');
    const remote = buildRemoteStore({ create: vi.fn(async () => created), update: vi.fn(async () => updated), remove: vi.fn(async () => undefined) });
    const store = createCachedRecipeStore(remote, () => true);
    await store.create(INPUT, KEEP_IMAGE);
    expect(readCachedRecipes().map((recipe) => recipe.title)).toEqual(['Soup']);
    await store.update('r1', INPUT, KEEP_IMAGE);
    expect(readCachedRecipes().map((recipe) => recipe.title)).toEqual(['Better soup']);
    await store.remove('r1');
    expect(readCachedRecipes()).toEqual([]);
  });

  it('passes server errors through instead of hiding them behind the copy', async () => {
    writeCachedRecipes([buildRecipe('r1', 'Tart')]);
    const store = createCachedRecipeStore(buildRemoteStore({ get: vi.fn(async () => Promise.reject(new ApiError(404, 'NOT_FOUND', 'Recipe not found'))) }), () => true);
    await expect(store.get('r1')).rejects.toThrow('Recipe not found');
  });
});

describe('cached recipe store while offline', () => {
  it('lists, filters and pages the copy', async () => {
    writeCachedRecipes([buildRecipe('a', 'Apple tart'), buildRecipe('bb', 'Lemon cake', { category: 'dessert', ingredients: [{ name: 'Lemon', quantity: null }] })]);
    const remote = buildRemoteStore();
    const store = createCachedRecipeStore(remote, () => false);
    const all = await store.list({ categories: [], query: '', page: 1 });
    const byIngredient = await store.list({ categories: [], query: 'lemon', page: 1 });
    const byCategory = await store.list({ categories: ['pastry'], query: '', page: 1 });
    expect(all.data.map((recipe) => recipe.title)).toEqual(['Lemon cake', 'Apple tart']);
    expect(byIngredient.data.map((recipe) => recipe.title)).toEqual(['Lemon cake']);
    expect(byCategory.data.map((recipe) => recipe.title)).toEqual(['Apple tart']);
    expect(remote.list).not.toHaveBeenCalled();
  });

  it('opens a copied recipe and explains when one is missing', async () => {
    const recipe = buildRecipe('r1', 'Tart');
    writeCachedRecipes([recipe]);
    const store = createCachedRecipeStore(buildRemoteStore(), () => false);
    expect(await store.get('r1')).toEqual(recipe);
    await expect(store.get('missing')).rejects.toThrow('not available offline');
  });

  it('falls back to the copy when the server cannot be reached', async () => {
    const recipe = buildRecipe('r1', 'Tart');
    writeCachedRecipes([recipe]);
    const remote = buildRemoteStore({ get: vi.fn(async () => Promise.reject(NETWORK)), list: vi.fn(async () => Promise.reject(NETWORK)) });
    const store = createCachedRecipeStore(remote, () => true);
    expect(await store.get('r1')).toEqual(recipe);
    expect((await store.list({ categories: [], query: '', page: 1 })).data).toHaveLength(1);
  });

  it('refuses to write while offline', async () => {
    const remote = buildRemoteStore();
    const store = createCachedRecipeStore(remote, () => false);
    await expect(store.create(INPUT, KEEP_IMAGE)).rejects.toThrow('You are offline');
    await expect(store.update('r1', INPUT, KEEP_IMAGE)).rejects.toThrow('You are offline');
    await expect(store.remove('r1')).rejects.toThrow('You are offline');
    expect(remote.create).not.toHaveBeenCalled();
  });
});
