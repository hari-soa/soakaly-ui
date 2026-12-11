import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api/api_error';
import { createHttpClient } from '../src/api/http_client';

const jsonResponse = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const setup = (respond: () => Response | Promise<Response>, token: string | null = null) => {
  const fetchImpl = vi.fn(async () => respond());
  const onUnauthorized = vi.fn();
  const client = createHttpClient({ baseUrl: 'https://api.test/api/v1', getToken: () => token, onUnauthorized, fetchImpl: fetchImpl as unknown as typeof fetch });
  return { client, fetchImpl, onUnauthorized };
};

const lastCall = (fetchImpl: ReturnType<typeof vi.fn>) => {
  const [url, init] = fetchImpl.mock.calls.at(-1) as unknown as [string, RequestInit];
  return { url, init, headers: init.headers as Record<string, string> };
};

describe('http client', () => {
  it('builds the url with a clean query string', async () => {
    const { client, fetchImpl } = setup(() => jsonResponse({ ok: true }));
    await client.get('/recipes', { query: { q: 'tart', page: 2, empty: '', missing: undefined, nothing: null } });
    expect(lastCall(fetchImpl).url).toBe('https://api.test/api/v1/recipes?q=tart&page=2');
  });

  it('sends the bearer token and json bodies', async () => {
    const { client, fetchImpl } = setup(() => jsonResponse({}), 'abc');
    await client.post('/recipes', { body: { title: 'Soup' } });
    const { init, headers } = lastCall(fetchImpl);
    expect(init.method).toBe('POST');
    expect(headers.authorization).toBe('Bearer abc');
    expect(headers['content-type']).toBe('application/json');
    expect(init.body).toBe('{"title":"Soup"}');
  });

  it('lets a call override the token', async () => {
    const { client, fetchImpl } = setup(() => jsonResponse({}), 'abc');
    await client.post('/auth/register', { token: 'registration', body: {} });
    expect(lastCall(fetchImpl).headers.authorization).toBe('Bearer registration');
    await client.get('/recipes', { token: null });
    expect(lastCall(fetchImpl).headers.authorization).toBeUndefined();
  });

  it('sends form data without a content type', async () => {
    const { client, fetchImpl } = setup(() => jsonResponse({}));
    const form = new FormData();
    form.append('image', new Blob(['x']), 'a.png');
    await client.put('/me/avatar', { form });
    const { init, headers } = lastCall(fetchImpl);
    expect(init.body).toBe(form);
    expect(headers['content-type']).toBeUndefined();
  });

  it('returns undefined on 204', async () => {
    const { client } = setup(() => new Response(null, { status: 204 }));
    expect(await client.delete('/recipes/1')).toBeUndefined();
  });

  it('turns error bodies into ApiError', async () => {
    const { client } = setup(() => jsonResponse({ error: { code: 'NOT_FOUND', message: 'Recipe not found', details: null } }, 404));
    await expect(client.get('/recipes/1')).rejects.toMatchObject({ status: 404, code: 'NOT_FOUND', message: 'Recipe not found' });
  });

  it('survives error bodies that are not json', async () => {
    const { client } = setup(() => new Response('boom', { status: 500 }));
    const error = (await client.get('/x').catch((caught: unknown) => caught)) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(500);
  });

  it('signals unauthorized only for signed in calls', async () => {
    const signedIn = setup(() => jsonResponse({ error: { code: 'UNAUTHORIZED', message: 'no' } }, 401), 'abc');
    await signedIn.client.get('/me').catch(() => undefined);
    expect(signedIn.onUnauthorized).toHaveBeenCalledOnce();

    const anonymous = setup(() => jsonResponse({ error: { code: 'UNAUTHORIZED', message: 'no' } }, 401));
    await anonymous.client.get('/me').catch(() => undefined);
    expect(anonymous.onUnauthorized).not.toHaveBeenCalled();
  });

  it('maps network failures', async () => {
    const { client } = setup(() => Promise.reject(new TypeError('failed')));
    await expect(client.get('/x')).rejects.toMatchObject({ status: 0, code: 'NETWORK' });
  });
});
