import { describe, expect, it, vi } from 'vitest';
import type { HttpClient } from '../src/api/http_client';

vi.mock('../src/features/recipes/image_tools', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/features/recipes/image_tools')>()),
  resizeImage: vi.fn(async () => new Blob(['small'], { type: 'image/jpeg' })),
}));

const { createApiRecipeStore } = await import('../src/features/recipes/api_recipe_store');

const RECIPE = { id: 'r1', imageUrl: null };

const buildClient = (): HttpClient & { calls: Array<[string, string, unknown]> } => {
  const calls: Array<[string, string, unknown]> = [];
  const respond = (method: string) => async (path: string, options?: unknown) => {
    calls.push([method, path, options]);
    return { ...RECIPE, imageUrl: method === 'PUT' && path.endsWith('/image') ? 'https://media.test/r1.jpg' : null };
  };
  return { calls, get: respond('GET'), post: respond('POST'), put: respond('PUT'), patch: respond('PATCH'), delete: respond('DELETE') } as never;
};

const INPUT = { title: 'Soup', category: 'meal', servings: null, prepTimeMinutes: null, ingredients: [{ name: 'Leek', quantity: null }], steps: ['Boil.'], sourceUrl: null, visibility: 'private' as const };

describe('api recipe store', () => {
  it('lists with filters in the query', async () => {
    const client = buildClient();
    await createApiRecipeStore(client).list({ categories: ['drinks', 'pastry'], query: ' mint ', page: 2 });
    expect(client.calls[0]).toEqual(['GET', '/recipes', { query: { category: 'drinks,pastry', q: 'mint', page: 2, limit: 12 } }]);
  });

  it('creates without touching the picture when kept', async () => {
    const client = buildClient();
    await createApiRecipeStore(client).create(INPUT, { kind: 'keep' });
    expect(client.calls.map(([method, path]) => `${method} ${path}`)).toEqual(['POST /recipes']);
  });

  it('uploads a resized picture after creating', async () => {
    const client = buildClient();
    const saved = await createApiRecipeStore(client).create(INPUT, { kind: 'replace', file: new Blob(['big']) });
    expect(client.calls.map(([method, path]) => `${method} ${path}`)).toEqual(['POST /recipes', 'PUT /recipes/r1/image']);
    const form = (client.calls[1]?.[2] as { form: FormData }).form;
    expect(form.get('image')).toBeInstanceOf(Blob);
    expect(saved.imageUrl).toBe('https://media.test/r1.jpg');
  });

  it('only deletes the picture when there is one', async () => {
    const client = buildClient();
    await createApiRecipeStore(client).update('r1', INPUT, { kind: 'remove' });
    expect(client.calls.map(([method, path]) => `${method} ${path}`)).toEqual(['PUT /recipes/r1']);
  });

  it('reads and deletes by id', async () => {
    const client = buildClient();
    const store = createApiRecipeStore(client);
    await store.get('r1');
    await store.remove('r1');
    expect(client.calls.map(([method, path]) => `${method} ${path}`)).toEqual(['GET /recipes/r1', 'DELETE /recipes/r1']);
  });
});
