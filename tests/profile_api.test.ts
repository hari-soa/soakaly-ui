import { describe, expect, it, vi } from 'vitest';
import type { HttpClient } from '../src/api/http_client';
import { createProfileApi } from '../src/features/profiles/profile_api';

const setup = () => {
  const respond = vi.fn(async (_path: string, _options?: unknown) => ({}));
  const client = { get: respond, put: respond, patch: respond, delete: respond, post: respond } as unknown as HttpClient;
  return { api: createProfileApi(client), respond };
};

describe('profile api', () => {
  it('reads profiles and their recipes with the username encoded', async () => {
    const { api, respond } = setup();
    await api.getProfile('marie.c');
    await api.listRecipes('marie.c', 2);
    expect(respond).toHaveBeenNthCalledWith(1, '/users/marie.c');
    expect(respond).toHaveBeenNthCalledWith(2, '/users/marie.c/recipes', { query: { page: 2, limit: 12 } });
  });

  it('follows and unfollows', async () => {
    const { api, respond } = setup();
    await api.follow('anna');
    await api.unfollow('anna');
    expect(respond).toHaveBeenNthCalledWith(1, '/users/anna/follow');
    expect(respond).toHaveBeenNthCalledWith(2, '/users/anna/follow');
  });

  it('lists followers and following', async () => {
    const { api, respond } = setup();
    await api.listFollows('anna', 'followers', 1);
    await api.listFollows('anna', 'following', 3);
    expect(respond).toHaveBeenNthCalledWith(1, '/users/anna/followers', { query: { page: 1, limit: 20 } });
    expect(respond).toHaveBeenNthCalledWith(2, '/users/anna/following', { query: { page: 3, limit: 20 } });
  });

  it('updates the account and the photo', async () => {
    const { api, respond } = setup();
    await api.updateMe({ profileName: 'Marie' });
    await api.setAvatar(new Blob(['x']));
    await api.removeAvatar();
    await api.deleteAccount();
    expect(respond).toHaveBeenNthCalledWith(1, '/me', { body: { profileName: 'Marie' } });
    const form = (respond.mock.calls[1]?.[1] as { form: FormData }).form;
    expect(form.get('image')).toBeInstanceOf(Blob);
    expect(respond).toHaveBeenNthCalledWith(3, '/me/avatar');
    expect(respond).toHaveBeenNthCalledWith(4, '/me');
  });
});
