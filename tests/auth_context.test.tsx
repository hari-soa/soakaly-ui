import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { readToken, saveToken } from '../src/api/session_token';
import { AuthProvider, useAuth } from '../src/features/auth/auth_context';
import type { AuthApi } from '../src/features/auth/auth_api';
import { ME, buildAuthApi } from './test_utils';

const setup = (api: AuthApi) => {
  const wrapper = ({ children }: { children: ReactNode }) => <AuthProvider api={api}>{children}</AuthProvider>;
  return renderHook(() => useAuth(), { wrapper });
};

describe('AuthProvider', () => {
  it('starts as guest without a token', () => {
    const { result } = setup(buildAuthApi());
    expect(result.current.status).toBe('guest');
    expect(result.current.user).toBeNull();
  });

  it('loads the user when a token exists', async () => {
    saveToken('stored');
    const { result } = setup(buildAuthApi());
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('signed_in'));
    expect(result.current.user).toEqual(ME);
  });

  it('opens a session after a Google sign in', async () => {
    const api = buildAuthApi({ signInWithGoogle: vi.fn(async () => ({ status: 'authenticated' as const, token: 'fresh', user: ME })) });
    const { result } = setup(api);
    let outcome = '';
    await act(async () => {
      outcome = await result.current.signInWithGoogle('google_token');
    });
    expect(outcome).toBe('signed_in');
    expect(readToken()).toBe('fresh');
    expect(result.current.user).toEqual(ME);
  });

  it('keeps a pending registration and finishes it', async () => {
    const register = vi.fn(async () => ({ status: 'authenticated' as const, token: 'session', user: ME }));
    const api = buildAuthApi({
      signInWithApple: vi.fn(async () => ({ status: 'registration_required' as const, registrationToken: 'reg', prefill: { firstName: 'Marie', lastName: 'Curie' } })),
      register,
    });
    const { result } = setup(api);
    await act(async () => {
      expect(await result.current.signInWithApple('apple_token', { firstName: 'Marie' })).toBe('registration_required');
    });
    expect(result.current.pendingRegistration?.registrationToken).toBe('reg');
    expect(readToken()).toBeNull();

    await act(async () => {
      await result.current.register({ username: 'marie', firstName: 'Marie', lastName: 'Curie' });
    });
    expect(register).toHaveBeenCalledWith({ username: 'marie', firstName: 'Marie', lastName: 'Curie', registrationToken: 'reg' });
    expect(result.current.status).toBe('signed_in');
    expect(result.current.pendingRegistration).toBeNull();
  });

  it('refuses to register without a pending registration', async () => {
    const { result } = setup(buildAuthApi());
    await expect(result.current.register({ username: 'marie', firstName: 'M', lastName: 'C' })).rejects.toThrow();
  });

  it('signs out and clears the token', async () => {
    saveToken('stored');
    const { result } = setup(buildAuthApi());
    await waitFor(() => expect(result.current.status).toBe('signed_in'));
    act(() => result.current.signOut());
    expect(readToken()).toBeNull();
    expect(result.current.status).toBe('guest');
    expect(result.current.user).toBeNull();
  });

  it('falls back to guest when the user cannot be loaded', async () => {
    saveToken('stored');
    const { result } = setup(buildAuthApi({ fetchMe: vi.fn(async () => Promise.reject(new Error('down'))) }));
    await waitFor(() => expect(result.current.status).toBe('guest'));
  });
});
