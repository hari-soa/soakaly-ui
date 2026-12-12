import { useMemo } from 'react';
import { useAuth } from '../auth/auth_context';
import { apiRecipeStore } from './api_recipe_store';
import { createCachedRecipeStore } from './cached_recipe_store';
import { createLocalRecipeStore, isLocalId } from './local_recipe_store';
import type { RecipeStore } from './recipe_store';

const localRecipeStore = createLocalRecipeStore();

const accountRecipeStore = createCachedRecipeStore(apiRecipeStore);

export const useRecipeStore = (): RecipeStore => {
  const { status } = useAuth();
  return useMemo(() => (status === 'signed_in' ? accountRecipeStore : localRecipeStore), [status]);
};

export const useRecipeStoreFor = (id: string | undefined): RecipeStore => {
  const defaultStore = useRecipeStore();
  if (!id) {
    return defaultStore;
  }
  return isLocalId(id) ? localRecipeStore : accountRecipeStore;
};
