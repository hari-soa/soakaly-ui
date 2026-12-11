import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/api/api_error';
import { saveToken } from '../src/api/session_token';
import { ME, buildAuthApi, renderApp } from './test_utils';

const registrationApi = (overrides = {}) =>
  buildAuthApi({
    signInWithGoogle: vi.fn(async () => ({ status: 'registration_required' as const, registrationToken: 'reg', prefill: { firstName: 'Marie', lastName: 'Curie' } })),
    ...overrides,
  });

describe('sign in page', () => {
  it('explains the guest mode and the missing configuration', () => {
    renderApp('/sign-in');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sign in');
    expect(screen.getByText('Google sign in is not configured yet.')).toBeInTheDocument();
    expect(screen.getByText('Apple sign in is not configured yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Continue without an account' })).toHaveAttribute('href', '/');
  });

  it('sends signed in users home', async () => {
    saveToken('stored');
    renderApp('/sign-in');
    expect(await screen.findByRole('heading', { level: 1, name: /Every recipe you love/ })).toBeInTheDocument();
  });
});

describe('register page', () => {
  it('redirects to sign in without a pending registration', () => {
    renderApp('/register');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sign in');
  });
});

describe('settings page', () => {
  it('invites guests to sign in', () => {
    renderApp('/settings');
    expect(screen.getByRole('link', { name: 'Sign in or create an account' })).toHaveAttribute('href', '/sign-in');
  });

  it('shows the account and signs out', async () => {
    saveToken('stored');
    renderApp('/settings');
    expect(await screen.findByRole('heading', { level: 1, name: ME.profileName })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('link', { name: 'Sign in or create an account' })).toBeInTheDocument();
  });
});

describe('registration flow', () => {
  const startRegistration = async (api = registrationApi()) => {
    const { RegisterPage } = await import('../src/pages/register/register_page');
    const { render } = await import('@testing-library/react');
    const { MemoryRouter } = await import('react-router');
    const { AuthProvider, useAuth } = await import('../src/features/auth/auth_context');
    const Starter = () => {
      const { signInWithGoogle, pendingRegistration } = useAuth();
      if (!pendingRegistration) {
        return <button onClick={() => void signInWithGoogle('token')}>start</button>;
      }
      return <RegisterPage />;
    };
    render(
      <MemoryRouter initialEntries={['/register']}>
        <AuthProvider api={api}>
          <Starter />
        </AuthProvider>
      </MemoryRouter>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'start' }));
    return api;
  };

  it('prefills the names and checks the username live', async () => {
    const api = await startRegistration();
    expect(await screen.findByLabelText('First name')).toHaveValue('Marie');
    expect(screen.getByLabelText('Last name')).toHaveValue('Curie');

    await userEvent.type(screen.getByLabelText('Username'), 'Marie_C');
    expect(await screen.findByText('This username is free')).toBeInTheDocument();
    expect(api.checkUsername).toHaveBeenCalledWith('marie_c');
    expect(screen.getByRole('button', { name: 'Start my notebook' })).toBeEnabled();
  });

  it('blocks invalid and taken usernames', async () => {
    const api = await startRegistration(registrationApi({ checkUsername: vi.fn(async () => false) }));
    await screen.findByLabelText('Username');
    await userEvent.type(screen.getByLabelText('Username'), 'ab');
    expect(screen.getByText('Use at least 3 characters')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start my notebook' })).toBeDisabled();

    await userEvent.type(screen.getByLabelText('Username'), 'cd');
    expect(await screen.findByText('This username is already taken')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start my notebook' })).toBeDisabled();
    expect(api.checkUsername).toHaveBeenCalled();
  });

  it('creates the account and opens the notebook', async () => {
    const register = vi.fn(async () => ({ status: 'authenticated' as const, token: 'session', user: ME }));
    await startRegistration(registrationApi({ register }));
    await userEvent.type(await screen.findByLabelText('Username'), 'marie');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Start my notebook' })).toBeEnabled());
    await userEvent.click(screen.getByRole('button', { name: 'Start my notebook' }));
    await waitFor(() => expect(register).toHaveBeenCalled());
    expect(register).toHaveBeenCalledWith(expect.objectContaining({ username: 'marie', firstName: 'Marie', lastName: 'Curie', birthDate: null, registrationToken: 'reg' }));
  });

  it('shows a conflict when the username was taken meanwhile', async () => {
    const register = vi.fn(async () => Promise.reject(new ApiError(409, 'CONFLICT', 'taken')));
    await startRegistration(registrationApi({ register }));
    await userEvent.type(await screen.findByLabelText('Username'), 'marie');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Start my notebook' })).toBeEnabled());
    await userEvent.click(screen.getByRole('button', { name: 'Start my notebook' }));
    expect(await screen.findByText('This username is already taken')).toBeInTheDocument();
  });
});
