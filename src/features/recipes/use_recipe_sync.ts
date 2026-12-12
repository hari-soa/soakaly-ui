import { useEffect } from 'react';
import { useAuth } from '../auth/auth_context';
import { useOnlineStatus } from '../offline/online_status';
import { apiRecipeStore } from './api_recipe_store';
import { syncAccountRecipes } from './sync_account_recipes';

export const useRecipeSync = (): void => {
  const { status } = useAuth();
  const online = useOnlineStatus();

  useEffect(() => {
    if (status !== 'signed_in' || !online) {
      return;
    }
    syncAccountRecipes(apiRecipeStore).catch(() => undefined);
  }, [status, online]);
};
