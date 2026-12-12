import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api/api_error';
import { saveToken } from '../src/api/session_token';
import { FollowButton } from '../src/components/profiles/follow_button';
import { OfflineBanner } from '../src/features/offline/offline_banner';
import { writeCachedMe, writeCachedRecipes } from '../src/features/offline/offline_storage';
import { ME, buildAuthApi, renderApp } from './test_utils';
import { buildRecipe, setOnline } from './offline_fixtures';
import { AuthProvider } from '../src/features/auth/auth_context';

afterEach(() => {
  vi.restoreAllMocks();
});

const signInOffline = () => {
  saveToken('stored');
  writeCachedMe(ME);
  return buildAuthApi({ fetchMe: vi.fn(async () => Promise.reject(new ApiError(0, 'NETWORK', 'The server could not be reached'))) });
};

describe('offline banner', () => {
  it('appears only while the connection is lost', () => {
    render(<OfflineBanner />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    act(() => setOnline(false));
    expect(screen.getByRole('status')).toHaveTextContent('You are offline');
    act(() => setOnline(true));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

describe('online only pages', () => {
  it('replaces the search with a notice', () => {
    setOnline(false);
    renderApp('/search');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Discover');
    expect(screen.getByText('Search needs an internet connection.')).toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });

  it('replaces the shared recipes with a notice', () => {
    setOnline(false);
    renderApp('/shared');
    expect(screen.getByText('Shared recipes needs an internet connection.')).toBeInTheDocument();
  });

  it('replaces the AI import with a notice', () => {
    setOnline(false);
    renderApp('/recipes/import');
    expect(screen.getByText('AI import needs an internet connection.')).toBeInTheDocument();
  });

  it('replaces the sign in buttons with a notice but keeps the guest link', () => {
    setOnline(false);
    renderApp('/sign-in');
    expect(screen.getByText('Signing in needs an internet connection.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Continue without an account' })).toBeInTheDocument();
  });

  it('works again once the connection is back', () => {
    setOnline(false);
    renderApp('/search');
    act(() => setOnline(true));
    expect(screen.getByRole('searchbox')).toBeInTheDocument();
  });
});

describe('online only actions', () => {
  it('disables follow while offline', () => {
    saveToken('stored');
    setOnline(false);
    render(
      <MemoryRouter>
        <AuthProvider api={buildAuthApi()}>
          <FollowButton username="anna" isFollowing={false} onChange={vi.fn()} />
        </AuthProvider>
      </MemoryRouter>,
    );
    return waitFor(() => expect(screen.getByRole('button', { name: 'Follow @anna' })).toBeDisabled());
  });

  it('disables editing the profile but still shows it', async () => {
    setOnline(false);
    renderApp('/settings', signInOffline());
    expect(await screen.findByText('Editing your profile needs an internet connection.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /first name/i })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: /first name/i })).toHaveValue('Marie');
  });
});

describe('recipes while offline', () => {
  it('lists and opens the copied recipes of the account', async () => {
    writeCachedRecipes([buildRecipe('r1', 'Offline tart'), buildRecipe('r22', 'Offline soup', { category: 'meal' })]);
    setOnline(false);
    renderApp('/', signInOffline());
    expect(await screen.findByText('Offline tart')).toBeInTheDocument();
    expect(screen.getByText('Offline soup')).toBeInTheDocument();
    await userEvent.click(screen.getAllByText('Offline tart')[0] as HTMLElement);
    expect(await screen.findByRole('heading', { level: 1, name: 'Offline tart' })).toBeInTheDocument();
    expect(screen.getByText('Bake.')).toBeInTheDocument();
  });

  it('disables sharing a copied recipe', async () => {
    writeCachedRecipes([buildRecipe('r1', 'Offline tart')]);
    setOnline(false);
    renderApp('/recipes/r1', signInOffline());
    expect(await screen.findByRole('button', { name: 'Share' })).toBeDisabled();
  });
});
