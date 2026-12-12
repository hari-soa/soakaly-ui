import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

type Listener = (event: Record<string, unknown>) => void;

const loadWorker = (cached: Record<string, unknown> = {}) => {
  const listeners: Record<string, Listener> = {};
  const store: Record<string, unknown> = { ...cached };
  const cache = { addAll: vi.fn(async () => undefined), match: vi.fn(async (key: unknown) => store[(key as { url: string }).url]), keys: vi.fn(async () => [] as unknown[]), delete: vi.fn(async () => true), put: vi.fn(async (key: unknown, value: unknown) => { store[String(key)] = value; }) };
  const caches = {
    open: vi.fn(async () => cache),
    match: vi.fn(async (key: unknown) => store[typeof key === 'string' ? key : (key as { url: string }).url]),
    keys: vi.fn(async () => ['old', 'soakaly-shell-v1']),
    delete: vi.fn(async () => true),
  };
  const fetchMock = vi.fn();
  const self = {
    location: { origin: 'https://app.test' },
    addEventListener: (name: string, listener: Listener) => {
      listeners[name] = listener;
    },
    skipWaiting: vi.fn(async () => undefined),
    clients: { claim: vi.fn(async () => undefined) },
  };
  vm.runInNewContext(readFileSync('public/service_worker.js', 'utf8'), { self, caches, fetch: fetchMock, URL, Promise });
  return { listeners, caches, cache, fetchMock, self };
};

const dispatch = (listeners: Record<string, Listener>, name: string, event: Record<string, unknown>) => {
  const listener = listeners[name];
  if (!listener) throw new Error(`missing ${name} listener`);
  listener(event);
};

const answerOf = (respondWith: { mock: { calls: unknown[][] } }) => respondWith.mock.calls[0]?.[0];

const fetchEvent = (url: string, init: { method?: string; mode?: string; destination?: string } = {}) => {
  const respondWith = vi.fn();
  return { respondWith, event: { request: { url, method: init.method ?? 'GET', mode: init.mode ?? 'cors', destination: init.destination ?? '' }, respondWith } };
};

describe('service worker', () => {
  it('precaches the app shell on install', async () => {
    const { listeners, cache, fetchMock } = loadWorker();
    fetchMock.mockResolvedValue({ text: async () => '' });
    let work: Promise<unknown> = Promise.resolve();
    dispatch(listeners, 'install', { waitUntil: (promise: Promise<unknown>) => (work = promise) });
    await work;
    expect(cache.addAll).toHaveBeenCalledWith(expect.arrayContaining(['/', '/manifest.webmanifest']));
  });

  it('also precaches the built scripts and styles listed in the page', async () => {
    const { listeners, cache, fetchMock } = loadWorker();
    fetchMock.mockResolvedValue({ text: async () => '<script src="/assets/index-abc.js"></script><link href="/assets/index-abc.css">' });
    let work: Promise<unknown> = Promise.resolve();
    dispatch(listeners, 'install', { waitUntil: (promise: Promise<unknown>) => (work = promise) });
    await work;
    expect(cache.addAll).toHaveBeenCalledWith(['/assets/index-abc.js', '/assets/index-abc.css']);
  });

  it('precaches the fonts used by the built styles', async () => {
    const { listeners, cache, fetchMock } = loadWorker();
    fetchMock
      .mockResolvedValueOnce({ text: async () => '<link href="/assets/index-abc.css">' })
      .mockResolvedValueOnce({ text: async () => '@font-face{src:url(/assets/inter-1.woff2) format("woff2"),url(/assets/inter-1.woff) format("woff")}' });
    let work: Promise<unknown> = Promise.resolve();
    dispatch(listeners, 'install', { waitUntil: (promise: Promise<unknown>) => (work = promise) });
    await work;
    expect(cache.addAll).toHaveBeenCalledWith(['/assets/inter-1.woff2']);
  });

  it('removes older caches on activate', async () => {
    const { listeners, caches } = loadWorker();
    let work: Promise<unknown> = Promise.resolve();
    dispatch(listeners, 'activate', { waitUntil: (promise: Promise<unknown>) => (work = promise) });
    await work;
    expect(caches.delete).toHaveBeenCalledWith('old');
    expect(caches.delete).not.toHaveBeenCalledWith('soakaly-shell-v1');
  });

  it('never handles api calls, other origins or writes', () => {
    const { listeners } = loadWorker();
    [
      fetchEvent('https://app.test/api/v1/recipes'),
      fetchEvent('https://api.other.test/api/v1/recipes'),
      fetchEvent('https://app.test/recipes', { method: 'POST' }),
    ].forEach(({ event, respondWith }) => {
      dispatch(listeners, 'fetch', event);
      expect(respondWith).not.toHaveBeenCalled();
    });
  });

  it('serves the cached shell when a page is opened offline', async () => {
    const shell = { shell: true };
    const { listeners, fetchMock } = loadWorker({ '/': shell });
    fetchMock.mockRejectedValue(new Error('offline'));
    const { event, respondWith } = fetchEvent('https://app.test/search', { mode: 'navigate' });
    dispatch(listeners, 'fetch', event);
    expect(await answerOf(respondWith)).toBe(shell);
  });

  it('answers assets from the cache while refreshing them', async () => {
    const cachedAsset = { cached: true };
    const { listeners, fetchMock, cache } = loadWorker({ 'https://app.test/assets/app.js': cachedAsset });
    fetchMock.mockResolvedValue({ ok: true, clone: () => ({ fresh: true }) });
    const { event, respondWith } = fetchEvent('https://app.test/assets/app.js');
    dispatch(listeners, 'fetch', event);
    expect(await answerOf(respondWith)).toBe(cachedAsset);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(cache.put).toHaveBeenCalled();
  });

  it('keeps uploaded images of the api and serves them offline', async () => {
    const cachedImage = { cached: true };
    const { listeners, fetchMock } = loadWorker({ 'https://api.test/uploads/r1.jpg': cachedImage });
    fetchMock.mockRejectedValue(new Error('offline'));
    const { event, respondWith } = fetchEvent('https://api.test/uploads/r1.jpg', { destination: 'image' });
    dispatch(listeners, 'fetch', event);
    expect(await answerOf(respondWith)).toBe(cachedImage);
  });

  it('stores uploaded images, including opaque answers', async () => {
    const { listeners, fetchMock, cache } = loadWorker();
    fetchMock.mockResolvedValue({ ok: false, type: 'opaque', clone: () => ({ copy: true }) });
    const { event, respondWith } = fetchEvent('https://api.test/uploads/r2.jpg', { destination: 'image' });
    dispatch(listeners, 'fetch', event);
    await answerOf(respondWith);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(cache.put).toHaveBeenCalled();
  });

  it('leaves other images and other origins alone', () => {
    const { listeners } = loadWorker();
    [fetchEvent('https://elsewhere.test/photo.jpg', { destination: 'image' }), fetchEvent('https://api.test/uploads/r1.jpg', { destination: 'script' })].forEach(({ event, respondWith }) => {
      dispatch(listeners, 'fetch', event);
      expect(respondWith).not.toHaveBeenCalled();
    });
  });

  it('keeps the image cache when cleaning old caches', async () => {
    const { listeners, caches } = loadWorker();
    caches.keys.mockResolvedValue(['old', 'soakaly-shell-v1', 'soakaly-images-v1']);
    let work: Promise<unknown> = Promise.resolve();
    dispatch(listeners, 'activate', { waitUntil: (promise: Promise<unknown>) => (work = promise) });
    await work;
    expect(caches.delete).toHaveBeenCalledWith('old');
    expect(caches.delete).not.toHaveBeenCalledWith('soakaly-images-v1');
  });
});
