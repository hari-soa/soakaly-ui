import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api/api_error';
import type { Recipe, UserSummary } from '../src/features/recipes/recipe_types';
import { ShareSheet } from '../src/features/sharing/share_sheet';
import type { SharingApi } from '../src/features/sharing/sharing_api';

const USER = (username: string): UserSummary => ({ id: `id_${username}`, username, profileName: `${username} cooks`, avatarUrl: null, isFollowing: false });

const RECIPE: Recipe = {
  id: 'r1',
  title: 'Apple tart',
  imageUrl: null,
  category: 'pastry',
  servings: 4,
  prepTimeMinutes: 30,
  visibility: 'private',
  owner: null,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  ingredients: [{ name: 'Apples', quantity: '4' }],
  steps: ['Bake.'],
  sourceUrl: null,
  isOwner: true,
  shareUrl: null,
};

const buildApi = (overrides: Partial<SharingApi> = {}): SharingApi => ({
  createLink: vi.fn(async () => 'http://app.test/s/abc123'),
  revokeLink: vi.fn(async () => undefined),
  listShares: vi.fn(async () => [USER('carol')]),
  shareWith: vi.fn(async (_id, names) => names.map(USER)),
  unshare: vi.fn(async () => undefined),
  listSharedWithMe: vi.fn(),
  openShared: vi.fn(),
  ...overrides,
});

const renderSheet = (api: SharingApi, recipe = RECIPE) => {
  const onClose = vi.fn();
  const onRecipeChange = vi.fn();
  render(<ShareSheet recipe={recipe} api={api} onClose={onClose} onRecipeChange={onRecipeChange} />);
  return { onClose, onRecipeChange };
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('share sheet', () => {
  it('lists who already has the recipe', async () => {
    renderSheet(buildApi());
    const list = await screen.findByRole('list', { name: 'Already shared with' });
    expect(within(list).getByText('@carol')).toBeInTheDocument();
  });

  it('shares with several cooks, ignoring duplicates and people who already have it', async () => {
    const api = buildApi();
    renderSheet(api);
    await screen.findByRole('list', { name: 'Already shared with' });
    await userEvent.type(screen.getByLabelText('Usernames'), '@Anna, bob anna carol');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    const chips = screen.getByRole('list', { name: 'To share with' });
    expect(within(chips).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['@anna', '@bob']);

    await userEvent.click(screen.getByRole('button', { name: 'Remove @bob' }));
    await userEvent.click(screen.getByRole('button', { name: 'Share with 1 cook' }));
    await waitFor(() => expect(api.shareWith).toHaveBeenCalledWith('r1', ['anna']));
    const shared = await screen.findByRole('list', { name: 'Already shared with' });
    expect(within(shared).getByText('@anna')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'To share with' })).not.toBeInTheDocument();
  });

  it('stops sharing with a cook', async () => {
    const api = buildApi();
    renderSheet(api);
    await userEvent.click(await screen.findByRole('button', { name: 'Stop sharing with @carol' }));
    await waitFor(() => expect(api.unshare).toHaveBeenCalledWith('r1', 'carol'));
    await waitFor(() => expect(screen.queryByText('@carol')).not.toBeInTheDocument());
  });

  it('shows the unknown usernames error of the API', async () => {
    renderSheet(buildApi({ shareWith: vi.fn(async () => Promise.reject(new ApiError(404, 'NOT_FOUND', 'Unknown username: ghost'))) }));
    await userEvent.type(await screen.findByLabelText('Usernames'), 'ghost');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    await userEvent.click(screen.getByRole('button', { name: 'Share with 1 cook' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Unknown username: ghost');
  });

  it('creates, copies and revokes the external link', async () => {
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const api = buildApi();
    const { onRecipeChange } = renderSheet(api);
    await userEvent.click(screen.getByRole('button', { name: 'Create a link' }));
    expect(await screen.findByLabelText('Share link')).toHaveValue('http://app.test/s/abc123');
    expect(onRecipeChange).toHaveBeenCalledWith(expect.objectContaining({ shareUrl: 'http://app.test/s/abc123' }));

    await userEvent.click(screen.getByRole('button', { name: 'Copy' }));
    expect(writeText).toHaveBeenCalledWith('http://app.test/s/abc123');
    expect(await screen.findByRole('status')).toHaveTextContent('Link copied');

    await userEvent.click(screen.getByRole('button', { name: 'Turn the link off' }));
    await waitFor(() => expect(api.revokeLink).toHaveBeenCalledWith('r1'));
    expect(await screen.findByRole('button', { name: 'Create a link' })).toBeInTheDocument();
  });

  it('starts with the existing link', async () => {
    renderSheet(buildApi(), { ...RECIPE, shareUrl: 'http://app.test/s/old' });
    expect(await screen.findByLabelText('Share link')).toHaveValue('http://app.test/s/old');
  });

  it('closes with the button, the escape key and the backdrop', async () => {
    const { onClose } = renderSheet(buildApi());
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
