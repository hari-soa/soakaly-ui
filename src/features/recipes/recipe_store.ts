import type { ImageChange, Recipe, RecipeFilters, RecipeInput, RecipePage } from './recipe_types';

export interface RecipeStore {
  list: (filters: RecipeFilters) => Promise<RecipePage>;
  get: (id: string) => Promise<Recipe>;
  create: (input: RecipeInput, image: ImageChange) => Promise<Recipe>;
  update: (id: string, input: RecipeInput, image: ImageChange) => Promise<Recipe>;
  remove: (id: string) => Promise<void>;
}

export const PAGE_SIZE = 12;
