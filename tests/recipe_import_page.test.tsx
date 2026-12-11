import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api/api_error';
import type { AiApi } from '../src/features/ai/ai_api';
import { RecipeImportPage } from '../src/pages/recipe_import/recipe_import_page';

const DRAFT = { title: 'Crepes', category: 'pastry', servings: 4, prepTimeMinutes: 20, ingredients: [{ name: 'Eggs', quantity: '3' }], steps: ['Mix.'], sourceUrl: null };

const buildApi = (overrides: Partial<AiApi> = {}): AiApi => ({
  draftFromUrl: vi.fn(async () => DRAFT),
  draftFromText: vi.fn(async () => DRAFT),
  draftFromFile: vi.fn(async () => DRAFT),
  ...overrides,
});

const Landing = () => {
  const location = useLocation();
  const draft = (location.state as { draft?: typeof DRAFT } | null)?.draft;
  return <p>Landed with {draft?.title ?? 'nothing'}</p>;
};

const renderPage = (api: AiApi) =>
  render(
    <MemoryRouter initialEntries={['/recipes/import']}>
      <Routes>
        <Route path="/recipes/import" element={<RecipeImportPage api={api} />} />
        <Route path="/recipes/new" element={<Landing />} />
      </Routes>
    </MemoryRouter>,
  );

describe('recipe import page', () => {
  it('writes a recipe from a link and hands the draft to the editor', async () => {
    const api = buildApi();
    renderPage(api);
    const submit = screen.getByRole('button', { name: 'Write the recipe' });
    expect(submit).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/Link to a web page/), 'https://example.test/crepes');
    await userEvent.click(submit);
    expect(await screen.findByText('Landed with Crepes')).toBeInTheDocument();
    expect(api.draftFromUrl).toHaveBeenCalledWith('https://example.test/crepes', expect.any(AbortSignal));
  });

  it('needs a long enough text', async () => {
    const api = buildApi();
    renderPage(api);
    await userEvent.click(screen.getByRole('tab', { name: 'Text' }));
    await userEvent.type(screen.getByLabelText('Recipe text'), 'too short');
    expect(screen.getByRole('button', { name: 'Write the recipe' })).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Recipe text'), ' but now it is long enough to be a recipe');
    await userEvent.click(screen.getByRole('button', { name: 'Write the recipe' }));
    expect(await screen.findByText('Landed with Crepes')).toBeInTheDocument();
    expect(api.draftFromText).toHaveBeenCalled();
  });

  it('sends a chosen file', async () => {
    const api = buildApi();
    renderPage(api);
    await userEvent.click(screen.getByRole('tab', { name: 'File' }));
    const file = new File(['recipe'], 'recipe.txt', { type: 'text/plain' });
    await userEvent.upload(screen.getByLabelText('Choose a file or drop it here', { exact: false }), file);
    expect(screen.getByText('recipe.txt')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Write the recipe' }));
    expect(await screen.findByText('Landed with Crepes')).toBeInTheDocument();
    expect(api.draftFromFile).toHaveBeenCalledWith(file, 'recipe.txt', expect.any(AbortSignal));
  });

  it('refuses unsupported files without calling the API', async () => {
    const api = buildApi();
    renderPage(api);
    await userEvent.click(screen.getByRole('tab', { name: 'File' }));
    const input = screen.getByLabelText('Choose a file or drop it here', { exact: false });
    await userEvent.upload(input, new File(['x'], 'doc.pdf', { type: 'application/pdf' }), { applyAccept: false });
    expect(await screen.findByRole('alert')).toHaveTextContent('picture, a video or a text file');
    expect(screen.getByRole('button', { name: 'Write the recipe' })).toBeDisabled();
    expect(api.draftFromFile).not.toHaveBeenCalled();
  });

  it('shows the message of the API and lets the person retry', async () => {
    const draftFromUrl = vi.fn().mockRejectedValueOnce(new ApiError(422, 'UNPROCESSABLE', 'No recipe was found in this source')).mockResolvedValueOnce(DRAFT);
    renderPage(buildApi({ draftFromUrl }));
    await userEvent.type(screen.getByLabelText(/Link to a web page/), 'https://example.test/none');
    await userEvent.click(screen.getByRole('button', { name: 'Write the recipe' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('No recipe was found in this source');
    await userEvent.click(screen.getByRole('button', { name: 'Write the recipe' }));
    await waitFor(() => expect(screen.getByText('Landed with Crepes')).toBeInTheDocument());
  });

  it('shows progress while the AI works', async () => {
    let finish: (value: typeof DRAFT) => void = () => undefined;
    const draftFromUrl = vi.fn(() => new Promise<typeof DRAFT>((resolve) => (finish = resolve)));
    renderPage(buildApi({ draftFromUrl }));
    await userEvent.type(screen.getByLabelText(/Link to a web page/), 'https://example.test/slow');
    await userEvent.click(screen.getByRole('button', { name: 'Write the recipe' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Reading the source');
    expect(screen.getByRole('button', { name: 'Write the recipe' })).toBeDisabled();
    finish(DRAFT);
    expect(await screen.findByText('Landed with Crepes')).toBeInTheDocument();
  });
});
