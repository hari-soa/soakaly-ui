import { PAGE_SIZE } from './recipe_store';
import type { Recipe, RecipeFilters, RecipePage, RecipeSummary } from './recipe_types';

export const toSummary = (recipe: Recipe): RecipeSummary => ({
  id: recipe.id,
  title: recipe.title,
  imageUrl: recipe.imageUrl,
  category: recipe.category,
  servings: recipe.servings,
  prepTimeMinutes: recipe.prepTimeMinutes,
  visibility: recipe.visibility,
  owner: recipe.owner,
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

export const listFromRecipes = (recipes: Recipe[], { categories, query, page, limit }: RecipeFilters): RecipePage => {
  const pageSize = limit ?? PAGE_SIZE;
  const matching = recipes
    .filter((recipe) => categories.length === 0 || categories.includes(recipe.category))
    .filter((recipe) => matchesQuery(recipe, query))
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  const start = (page - 1) * pageSize;
  return {
    data: matching.slice(start, start + pageSize).map(toSummary),
    pagination: { page, limit: pageSize, total: matching.length, totalPages: Math.max(1, Math.ceil(matching.length / pageSize)) },
  };
};
