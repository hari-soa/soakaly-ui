import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KEEP_IMAGE } from '../src/features/recipes/recipe_types';
import type { RecipeInput } from '../src/features/recipes/recipe_types';

vi.mock('../src/features/recipes/image_tools', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/features/recipes/image_tools')>()),
  resizeImage: vi.fn(async () => new Blob(['small'], { type: 'image/jpeg' })),
}));

const { LOCAL_STORAGE_KEY, LocalRecipeNotFoundError, StorageFullError, createLocalRecipeStore, isLocalId, readLocalRecipes } = await import('../src/features/recipes/local_recipe_store');

const input = (overrides: Partial<RecipeInput> = {}): RecipeInput => ({
  title: 'Chocolate cake',
  category: 'pastry',
  servings: 6,
  prepTimeMinutes: 45,
  ingredients: [{ name: 'Dark chocolate', quantity: '200 g' }],
  steps: ['Melt.', 'Bake.'],
  sourceUrl: null,
  visibility: 'private',
  ...overrides,
});

const store = createLocalRecipeStore();

beforeEach(() => {
  window.localStorage.clear();
});

describe('local recipe store', () => {
  it('creates and reads a recipe with a local id', async () => {
    const created = await store.create(input(), KEEP_IMAGE);
    expect(isLocalId(created.id)).toBe(true);
    expect(created).toMatchObject({ title: 'Chocolate cake', isOwner: true, owner: null, shareUrl: null, imageUrl: null });
    expect(await store.get(created.id)).toEqual(created);
  });

  it('stores a resized picture as a data url', async () => {
    const created = await store.create(input(), { kind: 'replace', file: new Blob(['big']) });
    expect(created.imageUrl).toMatch(/^data:image\/jpeg;base64,/);
  });

  it('updates, keeps or removes the picture', async () => {
    const created = await store.create(input(), { kind: 'replace', file: new Blob(['big']) });
    const renamed = await store.update(created.id, input({ title: 'Brownie' }), KEEP_IMAGE);
    expect(renamed.title).toBe('Brownie');
    expect(renamed.imageUrl).toBe(created.imageUrl);
    expect(renamed.createdAt).toBe(created.createdAt);
    const without = await store.update(created.id, input(), { kind: 'remove' });
    expect(without.imageUrl).toBeNull();
  });

  it('removes a recipe', async () => {
    const created = await store.create(input(), KEEP_IMAGE);
    await store.remove(created.id);
    expect(readLocalRecipes()).toEqual([]);
    await expect(store.get(created.id)).rejects.toBeInstanceOf(LocalRecipeNotFoundError);
    await expect(store.update(created.id, input(), KEEP_IMAGE)).rejects.toBeInstanceOf(LocalRecipeNotFoundError);
  });

  it('filters by category and by text in title or ingredients', async () => {
    await store.create(input({ title: 'Cake' }), KEEP_IMAGE);
    await store.create(input({ title: 'Mojito', category: 'drinks', ingredients: [{ name: 'Mint', quantity: null }] }), KEEP_IMAGE);
    const titles = async (filters: { categories: string[]; query: string }) => (await store.list({ ...filters, page: 1 })).data.map((recipe) => recipe.title);

    expect(await titles({ categories: [], query: '' })).toHaveLength(2);
    expect(await titles({ categories: ['drinks'], query: '' })).toEqual(['Mojito']);
    expect(await titles({ categories: ['drinks', 'pastry'], query: '' })).toHaveLength(2);
    expect(await titles({ categories: [], query: 'mint' })).toEqual(['Mojito']);
    expect(await titles({ categories: [], query: 'CAKE' })).toEqual(['Cake']);
    expect(await titles({ categories: ['pastry'], query: 'mint' })).toEqual([]);
  });

  it('lists the newest recipes first and paginates', async () => {
    for (let index = 1; index <= 14; index += 1) {
      vi.setSystemTime(new Date(2026, 0, index));
      await store.create(input({ title: `Recipe ${index}` }), KEEP_IMAGE);
    }
    vi.useRealTimers();
    const first = await store.list({ categories: [], query: '', page: 1 });
    const second = await store.list({ categories: [], query: '', page: 2 });
    expect(first.data).toHaveLength(12);
    expect(first.data[0]?.title).toBe('Recipe 14');
    expect(first.pagination).toEqual({ page: 1, limit: 12, total: 14, totalPages: 2 });
    expect(second.data.map((recipe) => recipe.title)).toEqual(['Recipe 2', 'Recipe 1']);
  });

  it('summaries do not carry the full content', async () => {
    await store.create(input(), KEEP_IMAGE);
    const [summary] = (await store.list({ categories: [], query: '', page: 1 })).data;
    expect(summary).not.toHaveProperty('ingredients');
  });

  it('survives corrupted storage', async () => {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, '{oops');
    expect(readLocalRecipes()).toEqual([]);
    window.localStorage.setItem(LOCAL_STORAGE_KEY, '{"a":1}');
    expect(readLocalRecipes()).toEqual([]);
  });

  it('reports a full storage', async () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    await expect(store.create(input(), KEEP_IMAGE)).rejects.toBeInstanceOf(StorageFullError);
    spy.mockRestore();
  });
});
