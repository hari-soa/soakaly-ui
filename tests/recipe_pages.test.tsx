import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { KEEP_IMAGE } from '../src/features/recipes/recipe_types';
import { createLocalRecipeStore } from '../src/features/recipes/local_recipe_store';
import { renderApp } from './test_utils';

const store = createLocalRecipeStore();

const seed = (title: string, category = 'pastry', ingredient = 'Flour') =>
  store.create(
    { title, category, servings: 4, prepTimeMinutes: 70, ingredients: [{ name: ingredient, quantity: '200 g' }], steps: ['Mix.', 'Bake.'], sourceUrl: 'https://www.example.test/tart', visibility: 'private' },
    KEEP_IMAGE,
  );

describe('library page as a guest', () => {
  it('shows an empty notebook with the guest note', async () => {
    renderApp('/');
    expect(await screen.findByText('a blank page')).toBeInTheDocument();
    expect(screen.getByText(/stay on this device/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add my first recipe' })).toHaveAttribute('href', '/recipes/new');
  });

  it('lists recipes and filters them by category and text', async () => {
    await seed('Apple tart');
    await seed('Mojito', 'drinks', 'Mint');
    renderApp('/');

    expect(await screen.findByRole('heading', { name: 'Apple tart' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mojito' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Drinks' }));
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Apple tart' })).not.toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'Mojito' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'All' }));
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search my recipes' }), 'flour');
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Mojito' })).not.toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'Apple tart' })).toBeInTheDocument();
  });

  it('explains when nothing matches', async () => {
    await seed('Apple tart');
    renderApp('/');
    await screen.findByRole('heading', { name: 'Apple tart' });
    await userEvent.type(screen.getByRole('searchbox'), 'zzz');
    expect(await screen.findByText('nothing here')).toBeInTheDocument();
  });
});

describe('recipe editor and detail as a guest', () => {
  it('writes a recipe by hand and opens it', async () => {
    renderApp('/recipes/new');
    await userEvent.type(screen.getByLabelText('Title'), 'Pancakes');
    await userEvent.click(screen.getByRole('radio', { name: 'Pastry' }));
    await userEvent.type(screen.getByLabelText('Servings', { exact: false }), '4');
    await userEvent.type(screen.getByLabelText('Quantity of ingredient 1'), '250 g');
    await userEvent.type(screen.getByLabelText('Name of ingredient 1'), 'Flour');
    await userEvent.click(screen.getByRole('button', { name: 'Add an ingredient' }));
    await userEvent.type(screen.getByLabelText('Name of ingredient 2'), 'Milk');
    await userEvent.type(screen.getByLabelText('Step 1'), 'Whisk everything.');
    await userEvent.click(screen.getByRole('button', { name: 'Save recipe' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Pancakes' })).toBeInTheDocument();
    expect(screen.getByText('Flour')).toBeInTheDocument();
    expect(screen.getByText('250 g')).toBeInTheDocument();
    expect(screen.getByText('Whisk everything.')).toBeInTheDocument();
    expect(screen.getByText('4 servings')).toBeInTheDocument();
    expect(screen.queryByLabelText('Make this recipe public')).not.toBeInTheDocument();
  });

  it('saves optional notes and shows them on the recipe', async () => {
    renderApp('/recipes/new');
    await userEvent.type(screen.getByLabelText('Title'), 'Pancakes');
    await userEvent.type(screen.getByLabelText('Name of ingredient 1'), 'Flour');
    await userEvent.type(screen.getByLabelText('Step 1'), 'Whisk everything.');
    await userEvent.type(screen.getByLabelText('Notes'), 'Rest the batter for an hour.');
    await userEvent.click(screen.getByRole('button', { name: 'Save recipe' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Pancakes' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Notes' })).toBeInTheDocument();
    expect(screen.getByText('Rest the batter for an hour.')).toBeInTheDocument();
  });

  it('shows no notes block for a recipe without notes', async () => {
    const recipe = await seed('Apple tart');
    renderApp(`/recipes/${recipe.id}`);
    expect(await screen.findByRole('heading', { level: 1, name: 'Apple tart' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: 'Notes' })).not.toBeInTheDocument();
  });

  it('shows what is missing before saving', async () => {
    renderApp('/recipes/new');
    await userEvent.click(screen.getByRole('button', { name: 'Save recipe' }));
    expect(await screen.findByText('Give your recipe a title')).toBeInTheDocument();
    expect(screen.getByText('Add at least one ingredient')).toBeInTheDocument();
    expect(screen.getByText('Add at least one step')).toBeInTheDocument();
  });

  it('opens the editor with an AI draft passed by the import page', async () => {
    const { render } = await import('@testing-library/react');
    const { MemoryRouter } = await import('react-router');
    const { App } = await import('../src/app/app');
    const { AuthProvider } = await import('../src/features/auth/auth_context');
    const { buildAuthApi } = await import('./test_utils');
    const draft = { title: 'Crepes', category: 'pastry', servings: 4, prepTimeMinutes: 20, ingredients: [{ name: 'Eggs', quantity: '3' }], steps: ['Mix.'], sourceUrl: 'https://example.test/crepes', notes: 'Rest the batter.' };
    render(
      <MemoryRouter initialEntries={[{ pathname: '/recipes/new', state: { draft } }]}>
        <AuthProvider api={buildAuthApi()}>
          <App />
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByRole('heading', { level: 1, name: 'Review the recipe' })).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('Crepes');
    expect(screen.getByLabelText('Name of ingredient 1')).toHaveValue('Eggs');
    expect(screen.getByLabelText('Notes')).toHaveValue('Rest the batter.');
  });

  it('shows details, edits and deletes', async () => {
    const recipe = await seed('Apple tart');
    renderApp(`/recipes/${recipe.id}`);
    expect(await screen.findByRole('heading', { level: 1, name: 'Apple tart' })).toBeInTheDocument();
    expect(screen.getByText('1 h 10')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'example.test' })).toHaveAttribute('href', 'https://www.example.test/tart');

    await userEvent.click(screen.getByRole('link', { name: 'Edit' }));
    const title = await screen.findByLabelText('Title');
    await userEvent.clear(title);
    await userEvent.type(title, 'Pear tart');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Pear tart' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    const dialog = screen.getByRole('alertdialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Yes, delete it' }));
    expect(await screen.findByText('a blank page')).toBeInTheDocument();
  });

  it('tells when a recipe is missing', async () => {
    renderApp('/recipes/local_missing');
    expect(await screen.findByRole('alert')).toHaveTextContent('not found');
  });
});
