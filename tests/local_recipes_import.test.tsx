import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api/api_error';

const create = vi.fn();

vi.mock('../src/features/recipes/api_recipe_store', () => ({ apiRecipeStore: { create: (...args: unknown[]) => create(...args) } }));

const { LocalRecipesImport } = await import('../src/features/recipes/local_recipes_import');
const { readLocalRecipes, writeLocalRecipes } = await import('../src/features/recipes/local_recipe_store');
const { dataUrlToBlob } = await import('../src/features/recipes/image_tools');

const local = (id: string, imageUrl: string | null = null) => ({
  id,
  title: `Recipe ${id}`,
  category: 'meal',
  servings: null,
  prepTimeMinutes: null,
  ingredients: [{ name: 'Leek', quantity: null }],
  steps: ['Boil.'],
  sourceUrl: null,
  visibility: 'private' as const,
  imageUrl,
  owner: null,
  isOwner: true,
  shareUrl: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

beforeEach(() => {
  create.mockReset();
});

describe('LocalRecipesImport', () => {
  it('renders nothing without local recipes', () => {
    const { container } = render(<LocalRecipesImport onDone={() => undefined} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('moves every recipe to the account and clears the device', async () => {
    writeLocalRecipes([local('local_1'), local('local_2', `data:image/jpeg;base64,${btoa('pic')}`)]);
    create.mockResolvedValue({});
    const onDone = vi.fn();
    render(<LocalRecipesImport onDone={onDone} />);

    expect(screen.getByText('2 recipes saved on this device')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add to my account' }));

    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(create).toHaveBeenCalledTimes(2);
    const [input, image] = create.mock.calls[0] as [Record<string, unknown>, { kind: string }];
    expect(input).toEqual({ title: 'Recipe local_1', category: 'meal', servings: null, prepTimeMinutes: null, ingredients: [{ name: 'Leek', quantity: null }], steps: ['Boil.'], sourceUrl: null, notes: null, visibility: 'private' });
    expect(image).toEqual({ kind: 'keep' });
    expect((create.mock.calls[1] as [unknown, { kind: string; file: Blob }])[1].kind).toBe('replace');
    expect(readLocalRecipes()).toEqual([]);
    expect(dataUrlToBlob).toBeDefined();
  });

  it('keeps what could not be moved', async () => {
    writeLocalRecipes([local('local_1'), local('local_2')]);
    create.mockResolvedValueOnce({}).mockRejectedValueOnce(new ApiError(500, 'INTERNAL', 'Server down'));
    render(<LocalRecipesImport onDone={() => undefined} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add to my account' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Server down');
    expect(readLocalRecipes().map((recipe) => recipe.id)).toEqual(['local_2']);
    expect(screen.getByText('1 recipe saved on this device')).toBeInTheDocument();
  });

  it('can be dismissed', async () => {
    writeLocalRecipes([local('local_1')]);
    render(<LocalRecipesImport onDone={() => undefined} />);
    await userEvent.click(screen.getByRole('button', { name: 'Not now' }));
    expect(screen.queryByText(/saved on this device/)).not.toBeInTheDocument();
    expect(readLocalRecipes()).toHaveLength(1);
  });
});
