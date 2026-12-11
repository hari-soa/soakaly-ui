import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { App } from '../src/app/app';
import type { Me } from '../src/api/types';
import { AuthProvider } from '../src/features/auth/auth_context';
import type { AuthApi } from '../src/features/auth/auth_api';

export const ME: Me = {
  id: '11111111-1111-1111-1111-111111111111',
  username: 'marie',
  profileName: 'Marie Cooks',
  avatarUrl: null,
  firstName: 'Marie',
  lastName: 'Curie',
  birthDate: null,
  createdAt: '2026-01-01T00:00:00.000Z',
};

export const buildAuthApi = (overrides: Partial<AuthApi> = {}): AuthApi => ({
  signInWithGoogle: vi.fn(),
  signInWithApple: vi.fn(),
  register: vi.fn(),
  checkUsername: vi.fn(async () => true),
  fetchMe: vi.fn(async () => ME),
  ...overrides,
});

export const renderApp = (path: string, api: AuthApi = buildAuthApi()) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider api={api}>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
