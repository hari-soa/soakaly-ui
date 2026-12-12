import { isNetworkError, NotAvailableOfflineError } from '../offline/offline_error';
import { hasQueuedOperations } from '../offline/offline_queue';
import { readAliases, readCachedRecipes, removeCachedRecipe, upsertCachedRecipe } from '../offline/offline_storage';
import { isPendingId } from '../offline/pending_ids';
import { isOnline } from '../offline/online_status';
import { createOffline, removeOffline, updateOffline } from './offline_recipe_writes';
import { listFromRecipes } from './recipe_queries';
import type { RecipeStore } from './recipe_store';
import type { Recipe } from './recipe_types';

const remember = (recipe: Recipe): Recipe => {
  if (recipe.isOwner) {
    upsertCachedRecipe(recipe);
  }
  return recipe;
};

const resolveId = (id: string): string => readAliases()[id] ?? id;

const findCached = (id: string): Recipe | undefined => readCachedRecipes().find((recipe) => recipe.id === id);

export const createCachedRecipeStore = (remote: RecipeStore, online: () => boolean = isOnline): RecipeStore => {
  const mustQueue = (id?: string): boolean => !online() || hasQueuedOperations() || (id !== undefined && isPendingId(id));

  return {
    list: async (filters) => {
      if (online() && !hasQueuedOperations()) {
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

    get: async (requestedId) => {
      const id = resolveId(requestedId);
      const cached = findCached(id);
      if (cached && (mustQueue(id) || !online())) {
        return cached;
      }
      if (online() && !isPendingId(id)) {
        try {
          return remember(await remote.get(id));
        } catch (error) {
          if (!isNetworkError(error)) {
            throw error;
          }
        }
      }
      if (!cached) {
        throw new NotAvailableOfflineError();
      }
      return cached;
    },

    create: async (input, image) => {
      if (mustQueue()) {
        return createOffline(input, image);
      }
      return remember(await remote.create(input, image));
    },

    update: async (requestedId, input, image) => {
      const id = resolveId(requestedId);
      if (mustQueue(id)) {
        return updateOffline(id, input, image);
      }
      return remember(await remote.update(id, input, image));
    },

    remove: async (requestedId) => {
      const id = resolveId(requestedId);
      if (mustQueue(id)) {
        return removeOffline(id);
      }
      await remote.remove(id);
      removeCachedRecipe(id);
    },
  };
};
