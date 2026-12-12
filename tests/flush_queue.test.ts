import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api/api_error';
import { readQueue, writeQueue } from '../src/features/offline/offline_queue';
import type { QueuedOperation } from '../src/features/offline/offline_queue';
import { readAliases, readCachedRecipes, writeCachedRecipes } from '../src/features/offline/offline_storage';
import { flushQueue } from '../src/features/recipes/flush_queue';
import { buildRecipe, buildRemoteStore } from './offline_fixtures';

const INPUT = { title: 'Soup', category: 'meal', servings: null, prepTimeMinutes: null, ingredients: [], steps: [], sourceUrl: null, visibility: 'private' as const };
const AT = '2026-03-01T10:00:00.000Z';
const BEFORE = '2026-03-01T09:00:00.000Z';
const AFTER = '2026-03-01T11:00:00.000Z';

const create = (tempId: string, image: string | null = null): QueuedOperation => ({ kind: 'create', tempId, input: INPUT, image, queuedAt: AT });
const update = (id: string): QueuedOperation => ({ kind: 'update', id, input: { ...INPUT, title: 'Edited' }, image: { kind: 'keep' }, queuedAt: AT });
const remove = (id: string): QueuedOperation => ({ kind: 'delete', id, queuedAt: AT });

afterEach(() => {
  vi.restoreAllMocks();
});

describe('flushQueue', () => {
  it('does nothing when nothing waits', async () => {
    expect(await flushQueue(buildRemoteStore())).toEqual({ applied: 0, dropped: 0, stopped: false });
  });

  it('sends created recipes in order and swaps the temporary copy', async () => {
    const created = buildRecipe('real', 'Soup');
    const remote = buildRemoteStore({ create: vi.fn(async () => created) });
    writeCachedRecipes([buildRecipe('pending_a', 'Soup')]);
    writeQueue([create('pending_a', 'data:image/jpeg;base64,AAAA')]);
    expect(await flushQueue(remote)).toEqual({ applied: 1, dropped: 0, stopped: false });
    const [, image] = (remote.create as ReturnType<typeof vi.fn>).mock.calls[0] as [unknown, { kind: string }];
    expect(image.kind).toBe('replace');
    expect(readCachedRecipes()).toEqual([created]);
    expect(readAliases()).toEqual({ pending_a: 'real' });
    expect(readQueue()).toEqual([]);
  });

  it('applies an edit when the server copy is older', async () => {
    const updated = buildRecipe('r1', 'Edited', { updatedAt: AFTER });
    const remote = buildRemoteStore({ get: vi.fn(async () => buildRecipe('r1', 'Old', { updatedAt: BEFORE })), update: vi.fn(async () => updated) });
    writeQueue([update('r1')]);
    expect(await flushQueue(remote)).toMatchObject({ applied: 1, dropped: 0 });
    expect(remote.update).toHaveBeenCalledTimes(1);
    expect(readCachedRecipes()).toEqual([updated]);
  });

  it('keeps the server copy when it was changed after the offline edit', async () => {
    const server = buildRecipe('r1', 'Changed elsewhere', { updatedAt: AFTER });
    const remote = buildRemoteStore({ get: vi.fn(async () => server), update: vi.fn() });
    writeQueue([update('r1')]);
    expect(await flushQueue(remote)).toMatchObject({ applied: 0, dropped: 1, stopped: false });
    expect(remote.update).not.toHaveBeenCalled();
    expect(readCachedRecipes()).toEqual([server]);
    expect(readQueue()).toEqual([]);
  });

  it('drops an edit of a recipe that no longer exists', async () => {
    const remote = buildRemoteStore({ get: vi.fn(async () => Promise.reject(new ApiError(404, 'NOT_FOUND', 'Gone'))) });
    writeQueue([update('r1')]);
    expect(await flushQueue(remote)).toMatchObject({ dropped: 1 });
    expect(readQueue()).toEqual([]);
  });

  it('deletes, even when the recipe was already deleted elsewhere', async () => {
    const remote = buildRemoteStore({ remove: vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new ApiError(404, 'NOT_FOUND', 'Gone')) });
    writeQueue([remove('r1'), remove('r2')]);
    expect(await flushQueue(remote)).toMatchObject({ applied: 2, dropped: 0 });
    expect(readQueue()).toEqual([]);
  });

  it('stops and keeps everything when the server cannot be reached', async () => {
    const remote = buildRemoteStore({ create: vi.fn(async () => Promise.reject(new ApiError(0, 'NETWORK', 'down'))) });
    writeQueue([create('pending_a'), remove('r1')]);
    expect(await flushQueue(remote)).toMatchObject({ applied: 0, stopped: true });
    expect(readQueue()).toHaveLength(2);
    expect(remote.remove).not.toHaveBeenCalled();
  });

  it('stops on server failures and expired sessions but keeps the queue', async () => {
    for (const status of [500, 401]) {
      writeQueue([create('pending_a')]);
      const remote = buildRemoteStore({ create: vi.fn(async () => Promise.reject(new ApiError(status, 'X', 'fail'))) });
      expect(await flushQueue(remote)).toMatchObject({ stopped: true });
      expect(readQueue()).toHaveLength(1);
    }
  });

  it('drops a change the server refuses and goes on with the next ones', async () => {
    const created = buildRecipe('real', 'Soup');
    const remote = buildRemoteStore({ create: vi.fn().mockRejectedValueOnce(new ApiError(400, 'BAD_REQUEST', 'Invalid')).mockResolvedValueOnce(created) });
    writeQueue([create('pending_a'), create('pending_b')]);
    expect(await flushQueue(remote)).toEqual({ applied: 1, dropped: 1, stopped: false });
    expect(readQueue()).toEqual([]);
  });

  it('runs one flush at a time', async () => {
    const remote = buildRemoteStore({ remove: vi.fn(async () => undefined) });
    writeQueue([remove('r1')]);
    const [first, second] = await Promise.all([flushQueue(remote), flushQueue(remote)]);
    expect(first).toBe(second);
    expect(remote.remove).toHaveBeenCalledTimes(1);
  });
});
