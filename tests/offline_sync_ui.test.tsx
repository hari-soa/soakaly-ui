import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api/api_error';
import { saveToken } from '../src/api/session_token';
import { OfflineBanner } from '../src/features/offline/offline_banner';
import { readQueue, writeQueue } from '../src/features/offline/offline_queue';
import { readCachedRecipes, writeCachedMe, writeCachedRecipes } from '../src/features/offline/offline_storage';
import { addDroppedChanges, dismissDroppedChanges } from '../src/features/offline/sync_report';
import { ME, buildAuthApi, renderApp } from './test_utils';
import { buildRecipe, buildRemoteStore, setOnline } from './offline_fixtures';
import { toSummary } from '../src/features/recipes/recipe_queries';

const remote = vi.hoisted(() => ({ store: null as unknown as import('../src/features/recipes/recipe_store').RecipeStore }));

vi.mock('../src/features/recipes/api_recipe_store', () => ({
  apiRecipeStore: new Proxy({}, { get: (_target, name: string) => (...args: unknown[]) => (remote.store as never as Record<string, (...a: unknown[]) => unknown>)[name]?.(...args) }),
}));

const INPUT = { title: 'Queued soup', category: 'meal', servings: null, prepTimeMinutes: null, ingredients: [], steps: [], sourceUrl: null, visibility: 'private' as const };

const signedIn = () => {
  saveToken('stored');
  writeCachedMe(ME);
  return buildAuthApi();
};

beforeEach(() => {
  remote.store = buildRemoteStore({
    list: vi.fn(async () => ({ data: [], pagination: { page: 1, limit: 50, total: 0, totalPages: 1 } })),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  dismissDroppedChanges();
});

describe('sending the offline changes', () => {
  it('sends them when the app opens online, then refreshes the copy', async () => {
    const created = buildRecipe('real', 'Queued soup');
    remote.store = buildRemoteStore({
      create: vi.fn(async () => created),
      list: vi.fn(async () => ({ data: [toSummary(created)], pagination: { page: 1, limit: 50, total: 1, totalPages: 1 } })),
      get: vi.fn(async () => created),
    });
    writeCachedRecipes([buildRecipe('pending_a', 'Queued soup')]);
    writeQueue([{ kind: 'create', tempId: 'pending_a', input: INPUT, image: null, queuedAt: '2026-03-01T10:00:00.000Z' }]);
    renderApp('/', signedIn());
    await waitFor(() => expect(remote.store.create).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(readQueue()).toEqual([]));
    await waitFor(() => expect(readCachedRecipes().map((recipe) => recipe.id)).toEqual(['real']));
  });

  it('waits for the connection to come back', async () => {
    remote.store = buildRemoteStore({ remove: vi.fn(async () => undefined), list: remote.store.list });
    writeCachedMe(ME);
    writeQueue([{ kind: 'delete', id: 'r1', queuedAt: '2026-03-01T10:00:00.000Z' }]);
    setOnline(false);
    renderApp('/', signedIn());
    await screen.findByText(/You are offline/);
    expect(remote.store.remove).not.toHaveBeenCalled();
    act(() => setOnline(true));
    await waitFor(() => expect(remote.store.remove).toHaveBeenCalledWith('r1'));
  });

  it('keeps the changes and does not refresh the copy while the server is unreachable', async () => {
    remote.store = buildRemoteStore({ remove: vi.fn(async () => Promise.reject(new ApiError(0, 'NETWORK', 'down'))), list: remote.store.list });
    writeCachedRecipes([buildRecipe('r2', 'Kept')]);
    writeQueue([{ kind: 'delete', id: 'r1', queuedAt: '2026-03-01T10:00:00.000Z' }]);
    renderApp('/', signedIn());
    await waitFor(() => expect(remote.store.remove).toHaveBeenCalled());
    expect(readQueue()).toHaveLength(1);
    expect(remote.store.list).not.toHaveBeenCalled();
  });
});

describe('offline banner with changes', () => {
  it('counts the changes that wait while offline', () => {
    writeQueue([{ kind: 'delete', id: 'r1', queuedAt: 'x' }, { kind: 'delete', id: 'r2', queuedAt: 'x' }]);
    setOnline(false);
    render(<OfflineBanner />);
    expect(screen.getByRole('status')).toHaveTextContent('2 waiting');
  });

  it('tells that changes are being sent', () => {
    writeQueue([{ kind: 'delete', id: 'r1', queuedAt: 'x' }]);
    render(<OfflineBanner />);
    expect(screen.getByRole('status')).toHaveTextContent('Sending your offline changes');
  });

  it('tells about changes that could not be applied and can be dismissed', async () => {
    render(<OfflineBanner />);
    act(() => addDroppedChanges(2));
    expect(screen.getByRole('alert')).toHaveTextContent('2 offline changes were not applied');
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('working offline from the pages', () => {
  it('writes a recipe offline and finds it in the notebook', async () => {
    setOnline(false);
    renderApp('/recipes/new', signedIn());
    await userEvent.type(await screen.findByLabelText('Title'), 'Queued soup');
    await userEvent.type(screen.getByLabelText('Name of ingredient 1'), 'Leek');
    await userEvent.type(screen.getByLabelText('Step 1'), 'Boil it.');
    await userEvent.click(screen.getByRole('button', { name: 'Save recipe' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Queued soup' })).toBeInTheDocument();
    expect(readQueue()).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Share' })).not.toBeInTheDocument();
  });

  it('warns before signing out with changes that were not sent', async () => {
    writeQueue([{ kind: 'delete', id: 'r1', queuedAt: 'x' }]);
    setOnline(false);
    renderApp('/settings', signedIn());
    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    expect(screen.getByRole('alert')).toHaveTextContent('1 change is still waiting');
    await userEvent.click(screen.getByRole('button', { name: 'Stay signed in' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await userEvent.click(screen.getByRole('button', { name: 'Sign out anyway' }));
    await waitFor(() => expect(readQueue()).toEqual([]));
  });
});
