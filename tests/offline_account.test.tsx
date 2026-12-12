import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api/api_error';
import { clearToken, saveToken } from '../src/api/session_token';
import { accountResponseCache } from '../src/features/offline/account_response_cache';
import { AuthProvider, useAuth } from '../src/features/auth/auth_context';
import {
  clearOfflineData,
  readCachedMe,
  readCachedRecipes,
  readCachedResponse,
  writeCachedMe,
  writeCachedRecipes,
  writeCachedResponse,
} from '../src/features/offline/offline_storage';
import { ME, buildAuthApi } from './test_utils';
import { buildRecipe } from './offline_fixtures';

const NETWORK = new ApiError(0, 'NETWORK', 'The server could not be reached');

const setup = (api = buildAuthApi()) => renderHook(() => useAuth(), { wrapper: ({ children }: { children: ReactNode }) => <AuthProvider api={api}>{children}</AuthProvider> });

afterEach(() => {
  vi.restoreAllMocks();
});

describe('account while offline', () => {
  it('keeps a copy of the profile after loading it', async () => {
    saveToken('stored');
    const { result } = setup();
    await waitFor(() => expect(result.current.status).toBe('signed_in'));
    expect(readCachedMe()).toEqual(ME);
  });

  it('stays signed in with the copied profile when the server cannot be reached', async () => {
    saveToken('stored');
    writeCachedMe(ME);
    const { result } = setup(buildAuthApi({ fetchMe: vi.fn(async () => Promise.reject(NETWORK)) }));
    await waitFor(() => expect(result.current.status).toBe('signed_in'));
    expect(result.current.user).toEqual(ME);
  });

  it('falls back to guest without a copied profile', async () => {
    saveToken('stored');
    const { result } = setup(buildAuthApi({ fetchMe: vi.fn(async () => Promise.reject(NETWORK)) }));
    await waitFor(() => expect(result.current.status).toBe('guest'));
  });

  it('does not trust the copy when the server refuses the session', async () => {
    saveToken('stored');
    writeCachedMe(ME);
    const { result } = setup(buildAuthApi({ fetchMe: vi.fn(async () => Promise.reject(new ApiError(401, 'UNAUTHORIZED', 'Expired'))) }));
    await waitFor(() => expect(result.current.status).toBe('guest'));
  });

  it('reloads the profile when the connection comes back', async () => {
    saveToken('stored');
    writeCachedMe(ME);
    const fresh = { ...ME, profileName: 'Marie Renamed' };
    const fetchMe = vi.fn().mockRejectedValueOnce(NETWORK).mockResolvedValue(fresh);
    const { result } = setup(buildAuthApi({ fetchMe }));
    await waitFor(() => expect(result.current.user).toEqual(ME));
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    await waitFor(() => expect(result.current.user).toEqual(fresh));
    expect(readCachedMe()).toEqual(fresh);
  });

  it('copies profile changes', async () => {
    saveToken('stored');
    const { result } = setup();
    await waitFor(() => expect(result.current.status).toBe('signed_in'));
    act(() => result.current.updateUser({ ...ME, profileName: 'New name' }));
    expect(readCachedMe()?.profileName).toBe('New name');
  });

  it('erases every offline copy when signing out', async () => {
    saveToken('stored');
    const { result } = setup();
    await waitFor(() => expect(result.current.status).toBe('signed_in'));
    writeCachedRecipes([buildRecipe('r1', 'Tart')]);
    writeCachedResponse('/users/marie', { id: 'x' });
    act(() => result.current.signOut());
    expect(readCachedMe()).toBeNull();
    expect(readCachedRecipes()).toEqual([]);
    expect(readCachedResponse('/users/marie')).toBeUndefined();
  });

  it('erases the copies when the session expires', async () => {
    saveToken('stored');
    const { result } = setup();
    await waitFor(() => expect(result.current.status).toBe('signed_in'));
    writeCachedRecipes([buildRecipe('r1', 'Tart')]);
    act(() => clearToken());
    expect(readCachedRecipes()).toEqual([]);
  });
});

describe('offline storage', () => {
  it('forgets the copied images too', () => {
    const remove = vi.fn(async () => true);
    vi.stubGlobal('caches', { delete: remove });
    clearOfflineData();
    expect(remove).toHaveBeenCalledWith('soakaly-images-v1');
    vi.unstubAllGlobals();
  });
});

describe('account response cache', () => {
  it('only accepts the profile of the signed in cook', () => {
    expect(accountResponseCache.shouldCache('/users/marie')).toBe(false);
    writeCachedMe(ME);
    expect(accountResponseCache.shouldCache('/users/marie')).toBe(true);
    expect(accountResponseCache.shouldCache('/users/marie/recipes')).toBe(true);
    expect(accountResponseCache.shouldCache('/users/marie/followers')).toBe(true);
    expect(accountResponseCache.shouldCache('/users/anna')).toBe(false);
    expect(accountResponseCache.shouldCache('/users/marietta')).toBe(false);
    expect(accountResponseCache.shouldCache('/recipes')).toBe(false);
    expect(accountResponseCache.shouldCache('/search/recipes')).toBe(false);
  });
});
