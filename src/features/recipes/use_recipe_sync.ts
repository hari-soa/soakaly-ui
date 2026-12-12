import { useEffect } from 'react';
import { useAuth } from '../auth/auth_context';
import { hasQueuedOperations, usePendingCount } from '../offline/offline_queue';
import { useOnlineStatus } from '../offline/online_status';
import { addDroppedChanges } from '../offline/sync_report';
import { apiRecipeStore } from './api_recipe_store';
import { flushQueue } from './flush_queue';
import { syncAccountRecipes } from './sync_account_recipes';

export const useRecipeSync = (): void => {
  const { status } = useAuth();
  const online = useOnlineStatus();
  const pending = usePendingCount();

  useEffect(() => {
    if (status !== 'signed_in' || !online) {
      return;
    }
    const run = async () => {
      if (hasQueuedOperations()) {
        addDroppedChanges((await flushQueue(apiRecipeStore)).dropped);
        if (hasQueuedOperations()) {
          return;
        }
      }
      await syncAccountRecipes(apiRecipeStore);
    };
    run().catch(() => undefined);
  }, [status, online, pending]);
};
