import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api/api_error';
import { saveToken } from '../src/api/session_token';
import { AuthProvider } from '../src/features/auth/auth_context';
import type { Recipe, RecipeSummary } from '../src/features/recipes/recipe_types';
import type { SharingApi } from '../src/features/sharing/sharing_api';
import { SharedPage } from '../src/pages/shared/shared_page';
import { SharedRecipePage } from '../src/pages/shared_recipe/shared_recipe_page';
import { buildAuthApi } from './test_utils';

const OWNER = { id: 'u1', username: 'anna', profileName: 'Anna cooks', avatarUrl: null, isFollowing: false };

const SUMMARY: RecipeSummary = { id: 'r1', title: 'Apple tart', imageUrl: null, category: 'pastry', servings: 4, prepTimeMinutes: 30, visibility: 'private', owner: OWNER, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' };

const RECIPE: Recipe = { ...SUMMARY, ingredients: [{ name: 'Apples', quantity: '4' }], steps: ['Bake the tart.'], sourceUrl: null, isOwner: false, shareUrl: null };

const buildApi = (overrides: Partial<SharingApi> = {}): SharingApi => ({
  createLink: vi.fn(),
  revokeLink: vi.fn(),
  listShares: vi.fn(),
  shareWith: vi.fn(),
  unshare: vi.fn(),
  listSharedWithMe: vi.fn(async () => ({ data: [SUMMARY], pagination: { page: 1, limit: 12, total: 1, totalPages: 1 } })),
  openShared: vi.fn(async () => RECIPE),
  ...overrides,
});

const renderAt = (path: string, api: SharingApi) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider api={buildAuthApi()}>
        <Routes>
          <Route path="/shared" element={<SharedPage api={api} />} />
          <Route path="/s/:token" element={<SharedRecipePage api={api} />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );

describe('shared with me page', () => {
  it('asks guests to sign in', () => {
    renderAt('/shared', buildApi());
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in');
  });

  it('lists the recipes other cooks shared', async () => {
    saveToken('stored');
    renderAt('/shared', buildApi());
    expect(await screen.findByRole('heading', { name: 'Apple tart' })).toBeInTheDocument();
    expect(screen.getByText('by @anna')).toBeInTheDocument();
  });

  it('has an empty state', async () => {
    saveToken('stored');
    renderAt('/shared', buildApi({ listSharedWithMe: vi.fn(async () => ({ data: [], pagination: { page: 1, limit: 12, total: 0, totalPages: 1 } })) }));
    expect(await screen.findByText('nothing yet')).toBeInTheDocument();
  });
});

describe('shared recipe page', () => {
  it('opens a recipe from its link and invites guests to join', async () => {
    const api = buildApi();
    renderAt('/s/abc123', api);
    expect(await screen.findByRole('heading', { level: 1, name: 'Apple tart' })).toBeInTheDocument();
    expect(screen.getByText('@anna shared this recipe with you.')).toBeInTheDocument();
    expect(screen.getByText('Bake the tart.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Join Soakaly' })).toBeInTheDocument();
    expect(api.openShared).toHaveBeenCalledWith('abc123');
  });

  it('does not invite signed in people to join', async () => {
    saveToken('stored');
    renderAt('/s/abc123', buildApi());
    await screen.findByRole('heading', { level: 1, name: 'Apple tart' });
    expect(screen.queryByRole('link', { name: 'Join Soakaly' })).not.toBeInTheDocument();
  });

  it('explains a revoked link', async () => {
    renderAt('/s/dead', buildApi({ openShared: vi.fn(async () => Promise.reject(new ApiError(404, 'NOT_FOUND', 'Recipe not found'))) }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Recipe not found');
  });
});
