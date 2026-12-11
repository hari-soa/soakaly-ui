import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api/api_error';
import { saveToken } from '../src/api/session_token';
import { AuthProvider } from '../src/features/auth/auth_context';
import type { ProfileApi } from '../src/features/profiles/profile_api';
import type { PublicProfile } from '../src/features/profiles/profile_types';
import type { RecipeSummary, UserSummary } from '../src/features/recipes/recipe_types';
import { FollowListPage } from '../src/pages/follow_list/follow_list_page';
import { ProfilePage } from '../src/pages/profile/profile_page';
import { ME, buildAuthApi } from './test_utils';

const USER = (username: string, extra: Partial<UserSummary> = {}): UserSummary => ({ id: `id_${username}`, username, profileName: `${username} cooks`, avatarUrl: null, isFollowing: false, ...extra });

const PROFILE: PublicProfile = { ...USER('anna'), followersCount: 5, followingCount: 2, recipesCount: 3, isSelf: false };

const RECIPE = (id: string, title: string): RecipeSummary => ({ id, title, imageUrl: null, category: 'pastry', servings: 4, prepTimeMinutes: 30, visibility: 'public', owner: USER('anna'), createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' });

const PAGINATION = { page: 1, limit: 12, total: 2, totalPages: 1 };

const buildApi = (overrides: Partial<ProfileApi> = {}): ProfileApi => ({
  getProfile: vi.fn(async () => PROFILE),
  listRecipes: vi.fn(async () => ({ data: [RECIPE('r1', 'Apple tart'), RECIPE('r2', 'Lemon cake')], pagination: PAGINATION })),
  follow: vi.fn(async () => undefined),
  unfollow: vi.fn(async () => undefined),
  listFollows: vi.fn(async () => ({ data: [USER('bob'), USER('carol', { isFollowing: true })], pagination: { page: 1, limit: 20, total: 2, totalPages: 1 } })),
  updateMe: vi.fn(),
  setAvatar: vi.fn(),
  removeAvatar: vi.fn(),
  deleteAccount: vi.fn(),
  ...overrides,
});

const renderProfile = (api: ProfileApi, path = '/u/anna') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider api={buildAuthApi()}>
        <Routes>
          <Route path="/u/:username" element={<ProfilePage api={api} />} />
          <Route path="/u/:username/:kind" element={<FollowListPage api={api} />} />
          <Route path="/sign-in" element={<p>sign in page</p>} />
          <Route path="/settings" element={<p>settings page</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );

describe('profile page', () => {
  it('shows the profile, its stats and its recipes', async () => {
    renderProfile(buildApi());
    expect(await screen.findByRole('heading', { level: 1, name: 'anna cooks' })).toBeInTheDocument();
    expect(screen.getByText('@anna')).toBeInTheDocument();
    expect(screen.getByLabelText('5 followers')).toBeInTheDocument();
    expect(screen.getByLabelText('2 following')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /followers/ })).toHaveAttribute('href', '/u/anna/followers');
    expect(screen.getByRole('heading', { name: 'Apple tart' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Lemon cake' })).toBeInTheDocument();
  });

  it('asks visitors to sign in before following', async () => {
    renderProfile(buildApi());
    const link = await screen.findByRole('link', { name: 'Follow' });
    expect(link).toHaveAttribute('href', '/sign-in');
  });

  it('follows and unfollows with the follower count moving', async () => {
    saveToken('stored');
    const api = buildApi();
    renderProfile(api);
    await userEvent.click(await screen.findByRole('button', { name: 'Follow @anna' }));
    await waitFor(() => expect(screen.getByLabelText('6 followers')).toBeInTheDocument());
    expect(api.follow).toHaveBeenCalledWith('anna');
    await userEvent.click(screen.getByRole('button', { name: 'Unfollow @anna' }));
    await waitFor(() => expect(screen.getByLabelText('5 followers')).toBeInTheDocument());
    expect(api.unfollow).toHaveBeenCalledWith('anna');
  });

  it('keeps the state and explains when following fails', async () => {
    saveToken('stored');
    renderProfile(buildApi({ follow: vi.fn(async () => Promise.reject(new ApiError(429, 'RATE', 'Too many requests'))) }));
    await userEvent.click(await screen.findByRole('button', { name: 'Follow @anna' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many requests');
    expect(screen.getByLabelText('5 followers')).toBeInTheDocument();
  });

  it('offers to edit your own profile', async () => {
    saveToken('stored');
    renderProfile(buildApi({ getProfile: vi.fn(async () => ({ ...PROFILE, ...USER(ME.username), isSelf: true })) }), `/u/${ME.username}`);
    expect(await screen.findByRole('link', { name: 'Edit profile' })).toHaveAttribute('href', '/settings');
    expect(screen.queryByRole('button', { name: /Follow/ })).not.toBeInTheDocument();
  });

  it('shows an empty state and an unknown cook', async () => {
    renderProfile(buildApi({ listRecipes: vi.fn(async () => ({ data: [], pagination: { ...PAGINATION, total: 0 } })) }));
    expect(await screen.findByText('No public recipe yet.')).toBeInTheDocument();
  });

  it('explains when the cook does not exist', async () => {
    renderProfile(buildApi({ getProfile: vi.fn(async () => Promise.reject(new ApiError(404, 'NOT_FOUND', 'User not found'))) }), '/u/ghost');
    expect(await screen.findByRole('alert')).toHaveTextContent('User not found');
  });

  it('loads more recipes', async () => {
    const listRecipes = vi
      .fn()
      .mockResolvedValueOnce({ data: [RECIPE('r1', 'Apple tart')], pagination: { page: 1, limit: 1, total: 2, totalPages: 2 } })
      .mockResolvedValueOnce({ data: [RECIPE('r2', 'Lemon cake')], pagination: { page: 2, limit: 1, total: 2, totalPages: 2 } });
    renderProfile(buildApi({ listRecipes }));
    await userEvent.click(await screen.findByRole('button', { name: 'Show more' }));
    expect(await screen.findByRole('heading', { name: 'Lemon cake' })).toBeInTheDocument();
    expect(listRecipes).toHaveBeenLastCalledWith('anna', 2);
    expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument();
  });
});

describe('follow list page', () => {
  it('lists followers with their follow state', async () => {
    saveToken('stored');
    renderProfile(buildApi(), '/u/anna/followers');
    expect(await screen.findByRole('heading', { level: 1, name: 'Followers' })).toBeInTheDocument();
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(within(items[0] as HTMLElement).getByRole('link', { name: /@bob/ })).toHaveAttribute('href', '/u/bob');
    expect(within(items[0] as HTMLElement).getByRole('button', { name: 'Follow @bob' })).toBeInTheDocument();
    expect(within(items[1] as HTMLElement).getByRole('button', { name: 'Unfollow @carol' })).toBeInTheDocument();
  });

  it('shows the following list and its empty state', async () => {
    renderProfile(buildApi({ listFollows: vi.fn(async () => ({ data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 1 } })) }), '/u/anna/following');
    expect(await screen.findByText('This cook does not follow anybody yet.')).toBeInTheDocument();
  });

  it('sends unknown lists back to the profile', async () => {
    renderProfile(buildApi(), '/u/anna/likes');
    expect(await screen.findByRole('heading', { level: 1, name: 'anna cooks' })).toBeInTheDocument();
  });
});
