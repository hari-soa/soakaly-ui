import { newPendingId, isPendingId } from '../offline/pending_ids';
import { readQueue, writeQueue } from '../offline/offline_queue';
import type { QueuedImage, QueuedOperation } from '../offline/offline_queue';
import { NotAvailableOfflineError } from '../offline/offline_error';
import { readCachedMe, readCachedRecipes, removeCachedRecipe, upsertCachedRecipe } from '../offline/offline_storage';
import { blobToDataUrl, LOCAL_MAX_SIDE, resizeImage } from './image_tools';
import type { ImageChange, Recipe, RecipeInput, UserSummary } from './recipe_types';

const toDataUrl = async (file: Blob): Promise<string> => blobToDataUrl(await resizeImage(file, LOCAL_MAX_SIDE, 0.75));

const toQueuedImage = async (change: ImageChange): Promise<QueuedImage> => {
  if (change.kind === 'replace') {
    return { kind: 'replace', dataUrl: await toDataUrl(change.file) };
  }
  return change.kind === 'remove' ? { kind: 'remove' } : { kind: 'keep' };
};

const ownerSummary = (): UserSummary | null => {
  const me = readCachedMe();
  return me ? { id: me.id, username: me.username, profileName: me.profileName, avatarUrl: me.avatarUrl, isFollowing: false } : null;
};

const findCached = (id: string): Recipe => {
  const recipe = readCachedRecipes().find((entry) => entry.id === id);
  if (!recipe) {
    throw new NotAvailableOfflineError();
  }
  return recipe;
};

const matchesCreate = (operation: QueuedOperation, id: string): boolean => operation.kind === 'create' && operation.tempId === id;

export const createOffline = async (input: RecipeInput, image: ImageChange): Promise<Recipe> => {
  const dataUrl = image.kind === 'replace' ? await toDataUrl(image.file) : null;
  const now = new Date().toISOString();
  const recipe: Recipe = {
    ...input,
    id: newPendingId(),
    imageUrl: dataUrl,
    owner: ownerSummary(),
    isOwner: true,
    shareUrl: null,
    createdAt: now,
    updatedAt: now,
  };
  writeQueue([...readQueue(), { kind: 'create', tempId: recipe.id, input, image: dataUrl, queuedAt: now }]);
  upsertCachedRecipe(recipe);
  return recipe;
};

export const updateOffline = async (id: string, input: RecipeInput, image: ImageChange): Promise<Recipe> => {
  const current = findCached(id);
  const queuedImage = await toQueuedImage(image);
  const now = new Date().toISOString();
  const imageUrl = queuedImage.kind === 'replace' ? queuedImage.dataUrl : queuedImage.kind === 'remove' ? null : current.imageUrl;
  const queue = readQueue();

  if (isPendingId(id)) {
    writeQueue(
      queue.map((operation) =>
        operation.kind === 'create' && matchesCreate(operation, id) ? { ...operation, input, image: imageUrl?.startsWith('data:') ? imageUrl : null, queuedAt: now } : operation,
      ),
    );
  } else {
    const previous = queue.find((operation) => operation.kind === 'update' && operation.id === id);
    const kept: QueuedImage = queuedImage.kind === 'keep' && previous?.kind === 'update' ? previous.image : queuedImage;
    const others = queue.filter((operation) => operation !== previous);
    writeQueue([...others, { kind: 'update', id, input, image: kept, queuedAt: now }]);
  }

  const updated: Recipe = { ...current, ...input, imageUrl, updatedAt: now };
  upsertCachedRecipe(updated);
  return updated;
};

export const removeOffline = async (id: string): Promise<void> => {
  const queue = readQueue();
  if (isPendingId(id)) {
    writeQueue(queue.filter((operation) => !matchesCreate(operation, id)));
  } else {
    const rest = queue.filter((operation) => !(operation.kind === 'update' && operation.id === id));
    const alreadyQueued = rest.some((operation) => operation.kind === 'delete' && operation.id === id);
    writeQueue(alreadyQueued ? rest : [...rest, { kind: 'delete', id, queuedAt: new Date().toISOString() }]);
  }
  removeCachedRecipe(id);
};
