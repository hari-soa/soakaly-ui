import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api/api_error';
import { readQueue } from '../src/features/offline/offline_queue';
import { readCachedRecipes, writeAlias, writeCachedMe, writeCachedRecipes } from '../src/features/offline/offline_storage';
import { isPendingId } from '../src/features/offline/pending_ids';
import { createCachedRecipeStore } from '../src/features/recipes/cached_recipe_store';
import { KEEP_IMAGE } from '../src/features/recipes/recipe_types';
import { ME } from './test_utils';
import { buildRecipe, buildRemoteStore } from './offline_fixtures';

vi.mock('../src/features/recipes/image_tools', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/features/recipes/image_tools')>()),
  resizeImage: vi.fn(async () => new Blob(['small'], { type: 'image/jpeg' })),
}));

const INPUT = { title: 'Soup', category: 'meal', servings: 2, prepTimeMinutes: 20, ingredients: [{ name: 'Leek', quantity: '2' }], steps: ['Boil.'], sourceUrl: null, visibility: 'private' as const };

const offlineStore = (remote = buildRemoteStore()) => ({ remote, store: createCachedRecipeStore(remote, () => false) });

afterEach(() => {
  vi.restoreAllMocks();
});

describe('creating a recipe offline', () => {
  it('shows it at once and queues it', async () => {
    writeCachedMe(ME);
    const { remote, store } = offlineStore();
    const created = await store.create(INPUT, KEEP_IMAGE);
    expect(isPendingId(created.id)).toBe(true);
    expect(created.owner?.username).toBe('marie');
    expect(readCachedRecipes()).toEqual([created]);
    expect(readQueue()).toEqual([expect.objectContaining({ kind: 'create', tempId: created.id, input: INPUT, image: null })]);
    expect(remote.create).not.toHaveBeenCalled();
    expect((await store.list({ categories: [], query: 'soup', page: 1 })).data).toHaveLength(1);
    expect(await store.get(created.id)).toEqual(created);
  });

  it('keeps the picture as a small data url', async () => {
    const { store } = offlineStore();
    const created = await store.create(INPUT, { kind: 'replace', file: new Blob(['big']) });
    expect(created.imageUrl).toMatch(/^data:/);
    expect(readQueue()[0]).toMatchObject({ kind: 'create', image: created.imageUrl });
  });

  it('merges later edits into the waiting creation', async () => {
    const { store } = offlineStore();
    const created = await store.create(INPUT, KEEP_IMAGE);
    const edited = await store.update(created.id, { ...INPUT, title: 'Leek soup' }, KEEP_IMAGE);
    expect(edited.title).toBe('Leek soup');
    expect(readQueue()).toHaveLength(1);
    expect(readQueue()[0]).toMatchObject({ kind: 'create', input: { title: 'Leek soup' } });
  });

  it('forgets a waiting creation that is deleted', async () => {
    const { store } = offlineStore();
    const created = await store.create(INPUT, KEEP_IMAGE);
    await store.remove(created.id);
    expect(readQueue()).toEqual([]);
    expect(readCachedRecipes()).toEqual([]);
  });

  it('keeps using a recipe under its new id once it was sent', async () => {
    const real = buildRecipe('real', 'Soup');
    writeCachedRecipes([real]);
    writeAlias('pending_old', 'real');
    const remote = buildRemoteStore({ get: vi.fn(async () => real), update: vi.fn(async () => real) });
    const store = createCachedRecipeStore(remote, () => true);
    await store.get('pending_old');
    expect(remote.get).toHaveBeenCalledWith('real');
    await store.update('pending_old', INPUT, KEEP_IMAGE);
    expect(remote.update).toHaveBeenCalledWith('real', INPUT, KEEP_IMAGE);
  });
});

describe('changing a recipe offline', () => {
  it('queues one update per recipe with the latest content', async () => {
    writeCachedRecipes([buildRecipe('r1', 'Tart')]);
    const { remote, store } = offlineStore();
    await store.update('r1', { ...INPUT, title: 'First' }, { kind: 'replace', file: new Blob(['x']) });
    const second = await store.update('r1', { ...INPUT, title: 'Second' }, KEEP_IMAGE);
    expect(second.title).toBe('Second');
    expect(readQueue()).toHaveLength(1);
    expect(readQueue()[0]).toMatchObject({ kind: 'update', id: 'r1', input: { title: 'Second' }, image: { kind: 'replace' } });
    expect(readCachedRecipes()[0]?.title).toBe('Second');
    expect(remote.update).not.toHaveBeenCalled();
  });

  it('refuses to change a recipe that was never copied', async () => {
    await expect(offlineStore().store.update('missing', INPUT, KEEP_IMAGE)).rejects.toThrow('not available offline');
  });

  it('queues a deletion and drops earlier updates of that recipe', async () => {
    writeCachedRecipes([buildRecipe('r1', 'Tart')]);
    const { store } = offlineStore();
    await store.update('r1', INPUT, KEEP_IMAGE);
    await store.remove('r1');
    await store.remove('r1');
    expect(readQueue()).toEqual([expect.objectContaining({ kind: 'delete', id: 'r1' })]);
    expect(readCachedRecipes()).toEqual([]);
  });
});

describe('while changes are waiting', () => {
  it('keeps queueing and reading the copy even though the connection is back', async () => {
    writeCachedRecipes([buildRecipe('r1', 'Tart')]);
    const offline = createCachedRecipeStore(buildRemoteStore(), () => false);
    await offline.update('r1', { ...INPUT, title: 'Edited offline' }, KEEP_IMAGE);

    const remote = buildRemoteStore({ list: vi.fn(), get: vi.fn() });
    const store = createCachedRecipeStore(remote, () => true);
    expect((await store.list({ categories: [], query: '', page: 1 })).data[0]?.title).toBe('Edited offline');
    expect((await store.get('r1')).title).toBe('Edited offline');
    await store.update('r1', { ...INPUT, title: 'Edited again' }, KEEP_IMAGE);
    expect(remote.update).not.toHaveBeenCalled();
    expect(readQueue()[0]).toMatchObject({ input: { title: 'Edited again' } });
  });

  it('reads a recipe of someone else from the server', async () => {
    const offline = createCachedRecipeStore(buildRemoteStore(), () => false);
    writeCachedRecipes([buildRecipe('r1', 'Tart')]);
    await offline.update('r1', INPUT, KEEP_IMAGE);
    const other = buildRecipe('o1', 'Public cake', { isOwner: false });
    const remote = buildRemoteStore({ get: vi.fn(async () => other) });
    expect(await createCachedRecipeStore(remote, () => true).get('o1')).toEqual(other);
  });

  it('still reports server problems of direct writes', async () => {
    const remote = buildRemoteStore({ create: vi.fn(async () => Promise.reject(new ApiError(400, 'BAD_REQUEST', 'Invalid recipe'))) });
    await expect(createCachedRecipeStore(remote, () => true).create(INPUT, KEEP_IMAGE)).rejects.toThrow('Invalid recipe');
    expect(readQueue()).toEqual([]);
  });
});
