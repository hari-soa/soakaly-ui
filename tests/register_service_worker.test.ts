import { describe, expect, it, vi } from 'vitest';
import { registerServiceWorker, SERVICE_WORKER_URL } from '../src/features/install/register_service_worker';

describe('registerServiceWorker', () => {
  it('does nothing when it is not enabled', () => {
    const register = vi.fn(async () => undefined);
    expect(registerServiceWorker({ serviceWorker: { register } }, false)).toBe(false);
    expect(register).not.toHaveBeenCalled();
  });

  it('does nothing when the browser has no service worker support', () => {
    expect(registerServiceWorker({}, true)).toBe(false);
  });

  it('registers the worker once the page is loaded', () => {
    const register = vi.fn(async () => undefined);
    expect(registerServiceWorker({ serviceWorker: { register } }, true)).toBe(true);
    expect(register).toHaveBeenCalledWith(SERVICE_WORKER_URL);
  });

  it('waits for the load event while the page is still loading', () => {
    const register = vi.fn(async () => undefined);
    const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
    registerServiceWorker({ serviceWorker: { register } }, true);
    expect(register).not.toHaveBeenCalled();
    window.dispatchEvent(new Event('load'));
    expect(register).toHaveBeenCalledWith(SERVICE_WORKER_URL);
    state.mockRestore();
  });

  it('ignores a failed registration', async () => {
    const register = vi.fn(async () => {
      throw new Error('blocked');
    });
    expect(() => registerServiceWorker({ serviceWorker: { register } }, true)).not.toThrow();
    await Promise.resolve();
  });
});
