import { describe, expect, it, vi } from 'vitest';
import { createHttpClient } from '../src/api/http_client';
import type { ResponseCache } from '../src/api/http_client';

const buildCache = (shouldCache = true): ResponseCache & { store: Record<string, unknown> } => {
  const store: Record<string, unknown> = {};
  return { store, shouldCache: () => shouldCache, read: (key) => store[key], write: (key, value) => { store[key] = value; } };
};

const jsonResponse = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

describe('http client response cache', () => {
  it('remembers successful reads', async () => {
    const cache = buildCache();
    const client = createHttpClient({ baseUrl: 'https://api.test', getToken: () => null, cache, fetchImpl: vi.fn(async () => jsonResponse({ name: 'Marie' })) });
    await client.get('/users/marie', { query: { page: 2 } });
    expect(cache.store['/users/marie?page=2']).toEqual({ name: 'Marie' });
  });

  it('answers from the memory when the server cannot be reached', async () => {
    const cache = buildCache();
    cache.store['/users/marie'] = { name: 'Marie' };
    const client = createHttpClient({ baseUrl: 'https://api.test', getToken: () => null, cache, fetchImpl: vi.fn(async () => Promise.reject(new TypeError('offline'))) });
    expect(await client.get('/users/marie')).toEqual({ name: 'Marie' });
  });

  it('still fails when nothing was remembered for that address', async () => {
    const client = createHttpClient({ baseUrl: 'https://api.test', getToken: () => null, cache: buildCache(), fetchImpl: vi.fn(async () => Promise.reject(new TypeError('offline'))) });
    await expect(client.get('/users/anna')).rejects.toMatchObject({ code: 'NETWORK' });
  });

  it('ignores addresses the cache does not accept and never remembers writes', async () => {
    const refusing = buildCache(false);
    const client = createHttpClient({ baseUrl: 'https://api.test', getToken: () => null, cache: refusing, fetchImpl: vi.fn(async () => jsonResponse({ ok: true })) });
    await client.get('/users/anna');
    expect(refusing.store).toEqual({});

    const cache = buildCache();
    const writer = createHttpClient({ baseUrl: 'https://api.test', getToken: () => null, cache, fetchImpl: vi.fn(async () => jsonResponse({ ok: true })) });
    await writer.patch('/me', { body: {} });
    expect(cache.store).toEqual({});
  });

  it('does not hide server errors behind remembered data', async () => {
    const cache = buildCache();
    cache.store['/users/marie'] = { name: 'Marie' };
    const client = createHttpClient({ baseUrl: 'https://api.test', getToken: () => null, cache, fetchImpl: vi.fn(async () => new Response(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Gone' } }), { status: 404 })) });
    await expect(client.get('/users/marie')).rejects.toMatchObject({ status: 404 });
  });
});
