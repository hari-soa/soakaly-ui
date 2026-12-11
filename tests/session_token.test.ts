import { describe, expect, it, vi } from 'vitest';
import { clearToken, readToken, saveToken, subscribeToToken } from '../src/api/session_token';

describe('session token', () => {
  it('stores and clears the token', () => {
    expect(readToken()).toBeNull();
    saveToken('abc');
    expect(readToken()).toBe('abc');
    clearToken();
    expect(readToken()).toBeNull();
  });

  it('notifies subscribers until they unsubscribe', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToToken(listener);
    saveToken('abc');
    clearToken();
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    saveToken('def');
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
