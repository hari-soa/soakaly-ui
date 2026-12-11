import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api/api_error';
import { readToken, saveToken } from '../src/api/session_token';
import { AuthProvider } from '../src/features/auth/auth_context';
import type { ProfileApi } from '../src/features/profiles/profile_api';
import { ProfileSettings } from '../src/features/profiles/profile_settings';
import { ME, buildAuthApi } from './test_utils';

vi.mock('../src/features/recipes/image_tools', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/features/recipes/image_tools')>()),
  resizeImage: vi.fn(async () => new Blob(['small'], { type: 'image/jpeg' })),
}));

const buildApi = (overrides: Partial<ProfileApi> = {}): ProfileApi =>
  ({
    updateMe: vi.fn(async (input) => ({ ...ME, ...input })),
    setAvatar: vi.fn(async () => ({ ...ME, avatarUrl: 'https://media.test/a.jpg' })),
    removeAvatar: vi.fn(async () => ME),
    deleteAccount: vi.fn(async () => undefined),
    ...overrides,
  }) as ProfileApi;

const renderSettings = (api: ProfileApi, authApi = buildAuthApi(), user = ME) => {
  saveToken('stored');
  return render(
    <MemoryRouter>
      <AuthProvider api={authApi}>
        <ProfileSettings user={user} api={api} />
      </AuthProvider>
    </MemoryRouter>,
  );
};

describe('profile settings', () => {
  it('saves the changed profile name and fields', async () => {
    const api = buildApi();
    renderSettings(api);
    const name = screen.getByLabelText('Profile name');
    await userEvent.clear(name);
    await userEvent.type(name, 'Marie in the kitchen');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Saved');
    expect(api.updateMe).toHaveBeenCalledWith({ profileName: 'Marie in the kitchen', firstName: 'Marie', lastName: 'Curie', birthDate: null });
  });

  it('checks a new username before sending it', async () => {
    const authApi = buildAuthApi({ checkUsername: vi.fn(async () => false) });
    const api = buildApi();
    renderSettings(api, authApi);
    const username = screen.getByLabelText('Username');
    await userEvent.clear(username);
    await userEvent.type(username, 'anna');
    expect(await screen.findByText('This username is already taken')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    expect(api.updateMe).not.toHaveBeenCalled();
  });

  it('sends the new username when it is free', async () => {
    const api = buildApi();
    renderSettings(api);
    const username = screen.getByLabelText('Username');
    await userEvent.clear(username);
    await userEvent.type(username, 'Marie_New');
    expect(await screen.findByText('This username is free')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(api.updateMe).toHaveBeenCalledWith(expect.objectContaining({ username: 'marie_new' })));
  });

  it('shows a conflict returned by the API', async () => {
    const api = buildApi({ updateMe: vi.fn(async () => Promise.reject(new ApiError(409, 'CONFLICT', 'taken'))) });
    renderSettings(api);
    const name = screen.getByLabelText('Profile name');
    await userEvent.type(name, '!');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('This username is already taken')).toBeInTheDocument();
  });

  it('changes and removes the photo', async () => {
    const api = buildApi();
    const { rerender } = renderSettings(api);
    await userEvent.upload(screen.getByLabelText('Add a photo'), new File(['x'], 'me.png', { type: 'image/png' }));
    await waitFor(() => expect(api.setAvatar).toHaveBeenCalled());

    rerender(
      <MemoryRouter>
        <AuthProvider api={buildAuthApi()}>
          <ProfileSettings user={{ ...ME, avatarUrl: 'https://media.test/a.jpg' }} api={api} />
        </AuthProvider>
      </MemoryRouter>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Remove photo' }));
    await waitFor(() => expect(api.removeAvatar).toHaveBeenCalled());
  });

  it('deletes the account after a confirmation and signs out', async () => {
    const api = buildApi();
    renderSettings(api);
    await userEvent.click(screen.getByRole('button', { name: 'Delete my account' }));
    expect(api.deleteAccount).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete everything' }));
    await waitFor(() => expect(api.deleteAccount).toHaveBeenCalled());
    await waitFor(() => expect(readToken()).toBeNull());
  });

  it('can back out of the deletion', async () => {
    const api = buildApi();
    renderSettings(api);
    await userEvent.click(screen.getByRole('button', { name: 'Delete my account' }));
    await userEvent.click(screen.getByRole('button', { name: 'Keep my account' }));
    expect(screen.getByRole('button', { name: 'Delete my account' })).toBeInTheDocument();
    expect(api.deleteAccount).not.toHaveBeenCalled();
  });
});
