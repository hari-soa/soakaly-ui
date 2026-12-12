import { readCachedRecipes, writeCachedRecipes } from '../offline/offline_storage';
import type { RecipeStore } from './recipe_store';
import type { Recipe, RecipeSummary } from './recipe_types';

export const SYNC_PAGE_SIZE = 50;

export const SYNC_DETAIL_BATCH = 4;

const isRecipe = (value: Recipe | undefined): value is Recipe => value !== undefined;

export const syncAccountRecipes = async (remote: RecipeStore): Promise<void> => {
  const summaries: RecipeSummary[] = [];
  let page = 1;
  let totalPages = 1;
  while (page <= totalPages) {
    const result = await remote.list({ categories: [], query: '', page, limit: SYNC_PAGE_SIZE });
    summaries.push(...result.data);
    totalPages = result.pagination.totalPages;
    page += 1;
  }

  const cached = new Map(readCachedRecipes().map((recipe) => [recipe.id, recipe]));
  const outdated = summaries.filter((summary) => cached.get(summary.id)?.updatedAt !== summary.updatedAt);
  const fresh = new Map<string, Recipe>();
  for (let index = 0; index < outdated.length; index += SYNC_DETAIL_BATCH) {
    const batch = outdated.slice(index, index + SYNC_DETAIL_BATCH);
    const loaded = await Promise.all(batch.map((summary) => remote.get(summary.id)));
    loaded.forEach((recipe) => fresh.set(recipe.id, recipe));
  }

  writeCachedRecipes(summaries.map((summary) => fresh.get(summary.id) ?? cached.get(summary.id)).filter(isRecipe));
};
