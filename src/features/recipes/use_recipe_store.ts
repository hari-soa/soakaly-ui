import { useMemo } from 'react';
import { useAuth } from '../auth/auth_context';
import { apiRecipeStore } from './api_recipe_store';
import { createLocalRecipeStore, isLocalId } from './local_recipe_store';
import type { RecipeStore } from './recipe_store';

const localRecipeStore = createLocalRecipeStore();

export const useRecipeStore = (): RecipeStore => {
  const { status } = useAuth();
  return useMemo(() => (status === 'signed_in' ? apiRecipeStore : localRecipeStore), [status]);
};

export const useRecipeStoreFor = (id: string | undefined): RecipeStore => {
  const defaultStore = useRecipeStore();
  if (!id) {
    return defaultStore;
  }
  return isLocalId(id) ? localRecipeStore : apiRecipeStore;
};
