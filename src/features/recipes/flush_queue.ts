import { isApiError } from '../../api/api_error';
import { isNetworkError } from '../offline/offline_error';
import { readQueue, writeQueue } from '../offline/offline_queue';
import type { QueuedOperation } from '../offline/offline_queue';
import { removeCachedRecipe, upsertCachedRecipe, writeAlias } from '../offline/offline_storage';
import { dataUrlToBlob } from './image_tools';
import type { RecipeStore } from './recipe_store';
import type { ImageChange } from './recipe_types';
import { KEEP_IMAGE } from './recipe_types';

export interface FlushResult {
  applied: number;
  dropped: number;
  stopped: boolean;
}

const sameOperation = (left: QueuedOperation, right: QueuedOperation): boolean => {
  if (left.kind !== right.kind) {
    return false;
  }
  if (left.kind === 'create' && right.kind === 'create') {
    return left.tempId === right.tempId;
  }
  return left.kind !== 'create' && right.kind !== 'create' && left.id === right.id;
};

const dequeue = (operation: QueuedOperation): void => {
  const queue = readQueue();
  const index = queue.findIndex((entry) => sameOperation(entry, operation));
  if (index >= 0) {
    writeQueue(queue.filter((_, position) => position !== index));
  }
};

const toImageChange = (image: QueuedOperation & { kind: 'update' }): ImageChange => {
  if (image.image.kind === 'replace') {
    return { kind: 'replace', file: dataUrlToBlob(image.image.dataUrl) };
  }
  return image.image.kind === 'remove' ? { kind: 'remove' } : KEEP_IMAGE;
};

const run = async (remote: RecipeStore, operation: QueuedOperation): Promise<'applied' | 'dropped'> => {
  if (operation.kind === 'create') {
    const image: ImageChange = operation.image ? { kind: 'replace', file: dataUrlToBlob(operation.image) } : KEEP_IMAGE;
    const created = await remote.create(operation.input, image);
    removeCachedRecipe(operation.tempId);
    upsertCachedRecipe(created);
    writeAlias(operation.tempId, created.id);
    return 'applied';
  }

  if (operation.kind === 'delete') {
    try {
      await remote.remove(operation.id);
    } catch (error) {
      if (!(isApiError(error) && error.status === 404)) {
        throw error;
      }
    }
    return 'applied';
  }

  const server = await remote.get(operation.id);
  if (server.updatedAt > operation.queuedAt) {
    upsertCachedRecipe(server);
    return 'dropped';
  }
  upsertCachedRecipe(await remote.update(operation.id, operation.input, toImageChange(operation)));
  return 'applied';
};

let running: Promise<FlushResult> | null = null;

const flush = async (remote: RecipeStore): Promise<FlushResult> => {
  const result: FlushResult = { applied: 0, dropped: 0, stopped: false };
  for (let operation = readQueue()[0]; operation; operation = readQueue()[0]) {
    try {
      const outcome = await run(remote, operation);
      result[outcome] += 1;
    } catch (error) {
      const retryLater = isNetworkError(error) || (isApiError(error) && (error.status >= 500 || error.status === 401));
      if (retryLater) {
        result.stopped = true;
        return result;
      }
      result.dropped += 1;
    }
    dequeue(operation);
  }
  return result;
};

export const flushQueue = (remote: RecipeStore): Promise<FlushResult> => {
  if (!running) {
    running = flush(remote).finally(() => {
      running = null;
    });
  }
  return running;
};
