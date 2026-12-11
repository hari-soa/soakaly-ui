import { apiClient } from '../../api/api_client';
import type { HttpClient } from '../../api/http_client';
import type { AuthResult, AuthenticatedSession, Me, PersonName, RegisterInput } from '../../api/types';

export interface AuthApi {
  signInWithGoogle: (idToken: string) => Promise<AuthResult>;
  signInWithApple: (idToken: string, name?: PersonName) => Promise<AuthResult>;
  register: (input: RegisterInput) => Promise<AuthenticatedSession>;
  checkUsername: (username: string) => Promise<boolean>;
  fetchMe: () => Promise<Me>;
}

export const createAuthApi = (client: HttpClient): AuthApi => ({
  signInWithGoogle: (idToken) => client.post<AuthResult>('/auth/google', { token: null, body: { idToken } }),
  signInWithApple: (idToken, name) => client.post<AuthResult>('/auth/apple', { token: null, body: { idToken, ...name } }),
  register: ({ registrationToken, ...body }) =>
    client.post<AuthenticatedSession>('/auth/register', { token: registrationToken, body: { registrationToken, ...body } }),
  checkUsername: async (username) => (await client.get<{ available: boolean }>('/auth/username-availability', { token: null, query: { username } })).available,
  fetchMe: () => client.get<Me>('/me'),
});

export const defaultAuthApi = createAuthApi(apiClient);
