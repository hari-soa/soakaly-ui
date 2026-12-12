import { isOnline } from '../offline/online_status';
import { isNetworkError, NotAvailableOfflineError, OfflineError } from '../offline/offline_error';
import { readCachedRecipes, removeCachedRecipe, upsertCachedRecipe } from '../offline/offline_storage';
import { listFromRecipes } from './recipe_queries';
import type { RecipeStore } from './recipe_store';
import type { Recipe } from './recipe_types';

const remember = (recipe: Recipe): Recipe => {
  if (recipe.isOwner) {
    upsertCachedRecipe(recipe);
  }
  return recipe;
};

export const createCachedRecipeStore = (remote: RecipeStore, online: () => boolean = isOnline): RecipeStore => {
  const requireOnline = () => {
    if (!online()) {
      throw new OfflineError();
    }
  };

  return {
    list: async (filters) => {
      if (online()) {
        try {
          return await remote.list(filters);
        } catch (error) {
          if (!isNetworkError(error)) {
            throw error;
          }
        }
      }
      return listFromRecipes(readCachedRecipes(), filters);
    },

    get: async (id) => {
      if (online()) {
        try {
          return remember(await remote.get(id));
        } catch (error) {
          if (!isNetworkError(error)) {
            throw error;
          }
        }
      }
      const cached = readCachedRecipes().find((recipe) => recipe.id === id);
      if (!cached) {
        throw new NotAvailableOfflineError();
      }
      return cached;
    },

    create: async (input, image) => {
      requireOnline();
      return remember(await remote.create(input, image));
    },

    update: async (id, input, image) => {
      requireOnline();
      return remember(await remote.update(id, input, image));
    },

    remove: async (id) => {
      requireOnline();
      await remote.remove(id);
      removeCachedRecipe(id);
    },
  };
};
