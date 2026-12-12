import { describe, expect, it, vi } from 'vitest';
import { readCachedRecipes, writeCachedRecipes } from '../src/features/offline/offline_storage';
import { syncAccountRecipes } from '../src/features/recipes/sync_account_recipes';
import { toSummary } from '../src/features/recipes/recipe_queries';
import type { Recipe } from '../src/features/recipes/recipe_types';
import { buildRecipe, buildRemoteStore } from './offline_fixtures';

const pagesOf = (recipes: Recipe[], size: number) => async ({ page }: { page: number }) => ({
  data: recipes.slice((page - 1) * size, page * size).map(toSummary),
  pagination: { page, limit: size, total: recipes.length, totalPages: Math.ceil(recipes.length / size) },
});

describe('syncAccountRecipes', () => {
  it('copies every recipe of every page', async () => {
    const recipes = [buildRecipe('a', 'One'), buildRecipe('bb', 'Two'), buildRecipe('ccc', 'Three')];
    const remote = buildRemoteStore({ list: vi.fn(pagesOf(recipes, 2)), get: vi.fn(async (id: string) => recipes.find((recipe) => recipe.id === id) as Recipe) });
    await syncAccountRecipes(remote);
    expect(readCachedRecipes().map((recipe) => recipe.id).sort()).toEqual(['a', 'bb', 'ccc']);
    expect(remote.list).toHaveBeenCalledTimes(2);
    expect(remote.get).toHaveBeenCalledTimes(3);
  });

  it('only downloads recipes that changed and drops deleted ones', async () => {
    const unchanged = buildRecipe('a', 'Same');
    const changedBefore = buildRecipe('bb', 'Old title');
    const gone = buildRecipe('ccc', 'Deleted');
    writeCachedRecipes([unchanged, changedBefore, gone]);
    const changedNow = buildRecipe('bb', 'New title', { updatedAt: '2026-03-01T00:00:00.000Z' });
    const added = buildRecipe('dddd', 'Brand new');
    const current = [unchanged, changedNow, added];
    const remote = buildRemoteStore({ list: vi.fn(pagesOf(current, 50)), get: vi.fn(async (id: string) => current.find((recipe) => recipe.id === id) as Recipe) });
    await syncAccountRecipes(remote);
    expect(remote.get).toHaveBeenCalledTimes(2);
    expect(remote.get).not.toHaveBeenCalledWith('a');
    expect(readCachedRecipes().map((recipe) => recipe.title).sort()).toEqual(['Brand new', 'New title', 'Same']);
  });

  it('keeps the previous copy when the server fails halfway', async () => {
    const before = buildRecipe('a', 'Kept');
    writeCachedRecipes([before]);
    const remote = buildRemoteStore({ list: vi.fn(pagesOf([buildRecipe('bb', 'Two')], 50)), get: vi.fn(async () => Promise.reject(new Error('down'))) });
    await expect(syncAccountRecipes(remote)).rejects.toThrow('down');
    expect(readCachedRecipes()).toEqual([before]);
  });
});
