import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api/api_error';
import { AuthProvider } from '../src/features/auth/auth_context';
import type { SearchApi } from '../src/features/search/search_api';
import type { RecipeSummary, UserSummary } from '../src/features/recipes/recipe_types';
import { SearchPage } from '../src/pages/search/search_page';
import { buildAuthApi } from './test_utils';

const USER: UserSummary = { id: 'u1', username: 'anna', profileName: 'Anna cooks', avatarUrl: null, isFollowing: false };

const RECIPE = (id: string, title: string): RecipeSummary => ({ id, title, imageUrl: null, category: 'pastry', servings: 4, prepTimeMinutes: 30, visibility: 'public', owner: USER, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' });

const page = <T,>(data: T[], current = 1, totalPages = 1) => ({ data, pagination: { page: current, limit: 12, total: data.length, totalPages } });

const buildApi = (overrides: Partial<SearchApi> = {}): SearchApi => ({
  searchRecipes: vi.fn(async () => page([RECIPE('r1', 'Apple tart')])),
  searchUsers: vi.fn(async () => page([USER])),
  ...overrides,
});

const renderPage = (api: SearchApi, path = '/search') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider api={buildAuthApi()}>
        <SearchPage api={api} />
      </AuthProvider>
    </MemoryRouter>,
  );

describe('search page', () => {
  it('invites the person to type before searching', () => {
    const api = buildApi();
    renderPage(api);
    expect(screen.getByText('what are you craving?')).toBeInTheDocument();
    expect(api.searchRecipes).not.toHaveBeenCalled();
  });

  it('searches public recipes and shows their authors', async () => {
    const api = buildApi();
    renderPage(api);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search' }), 'tart');
    expect(await screen.findByRole('heading', { name: 'Apple tart' })).toBeInTheDocument();
    expect(screen.getByText('by @anna')).toBeInTheDocument();
    expect(api.searchRecipes).toHaveBeenLastCalledWith('tart', [], 1);
  });

  it('filters recipe results by category', async () => {
    const api = buildApi();
    renderPage(api, '/search?q=tart');
    await screen.findByRole('heading', { name: 'Apple tart' });
    await userEvent.click(screen.getByRole('button', { name: 'Pastry' }));
    await waitFor(() => expect(api.searchRecipes).toHaveBeenLastCalledWith('tart', ['pastry'], 1));
  });

  it('switches to cooks', async () => {
    const api = buildApi();
    renderPage(api, '/search?q=anna');
    await userEvent.click(screen.getByRole('tab', { name: 'Cooks' }));
    expect(await screen.findByRole('link', { name: /@anna/ })).toHaveAttribute('href', '/u/anna');
    expect(api.searchUsers).toHaveBeenCalledWith('anna', 1);
    expect(screen.queryByRole('button', { name: 'Pastry' })).not.toBeInTheDocument();
  });

  it('says when nothing matches', async () => {
    renderPage(buildApi({ searchRecipes: vi.fn(async () => page<RecipeSummary>([])) }), '/search?q=zzz');
    expect(await screen.findByText('nothing found')).toBeInTheDocument();
  });

  it('shows API errors', async () => {
    renderPage(buildApi({ searchRecipes: vi.fn(async () => Promise.reject(new ApiError(429, 'RATE', 'Too many searches'))) }), '/search?q=tart');
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many searches');
  });

  it('loads more results', async () => {
    const searchRecipes = vi.fn().mockResolvedValueOnce(page([RECIPE('r1', 'Apple tart')], 1, 2)).mockResolvedValueOnce(page([RECIPE('r2', 'Pear tart')], 2, 2));
    renderPage(buildApi({ searchRecipes }), '/search?q=tart');
    await userEvent.click(await screen.findByRole('button', { name: 'Show more' }));
    expect(await screen.findByRole('heading', { name: 'Pear tart' })).toBeInTheDocument();
    expect(searchRecipes).toHaveBeenLastCalledWith('tart', [], 2);
  });
});
