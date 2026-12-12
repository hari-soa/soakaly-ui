import { describe, expect, it, vi } from 'vitest';
import type { HttpClient } from '../src/api/http_client';
import { createSearchApi } from '../src/features/search/search_api';
import { createSharingApi } from '../src/features/sharing/sharing_api';

const setup = (payload: unknown = {}) => {
  const respond = vi.fn(async (_path: string, _options?: unknown) => payload);
  const client = { get: respond, put: respond, post: respond, delete: respond, patch: respond } as unknown as HttpClient;
  return { respond, client };
};

describe('search api', () => {
  it('searches recipes with categories', async () => {
    const { respond, client } = setup();
    await createSearchApi(client).searchRecipes(' tart ', ['pastry', 'dessert'], 2);
    expect(respond).toHaveBeenCalledWith('/search/recipes', { query: { q: 'tart', category: 'pastry,dessert', page: 2, limit: 12 } });
  });

  it('searches cooks', async () => {
    const { respond, client } = setup();
    await createSearchApi(client).searchUsers('anna', 1);
    expect(respond).toHaveBeenCalledWith('/search/users', { query: { q: 'anna', page: 1, limit: 12 } });
  });
});

describe('sharing api', () => {
  it('creates and revokes the link', async () => {
    const { respond, client } = setup({ url: 'http://app.test/s/abc' });
    const api = createSharingApi(client);
    expect(await api.createLink('r1')).toBe('http://app.test/s/abc');
    await api.revokeLink('r1');
    expect(respond).toHaveBeenNthCalledWith(1, '/recipes/r1/share-link');
    expect(respond).toHaveBeenNthCalledWith(2, '/recipes/r1/share-link');
  });

  it('lists, adds and removes shares', async () => {
    const { respond, client } = setup({ data: [{ id: 'u1' }] });
    const api = createSharingApi(client);
    expect(await api.listShares('r1')).toEqual([{ id: 'u1' }]);
    expect(await api.shareWith('r1', ['anna', 'bob'])).toEqual([{ id: 'u1' }]);
    await api.unshare('r1', 'anna');
    expect(respond).toHaveBeenNthCalledWith(1, '/recipes/r1/shares');
    expect(respond).toHaveBeenNthCalledWith(2, '/recipes/r1/shares', { body: { usernames: ['anna', 'bob'] } });
    expect(respond).toHaveBeenNthCalledWith(3, '/recipes/r1/shares/anna');
  });

  it('lists what was shared with me and opens a link', async () => {
    const { respond, client } = setup();
    const api = createSharingApi(client);
    await api.listSharedWithMe(3);
    await api.openShared('tok/en');
    expect(respond).toHaveBeenNthCalledWith(1, '/recipes/shared-with-me', { query: { page: 3, limit: 12 } });
    expect(respond).toHaveBeenNthCalledWith(2, '/shared/tok%2Fen');
  });
});
