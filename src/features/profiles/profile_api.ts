import { apiClient } from '../../api/api_client';
import type { HttpClient } from '../../api/http_client';
import type { Me } from '../../api/types';
import type { RecipePage } from '../recipes/recipe_types';
import type { PublicProfile, UserPage } from './profile_types';

export const PROFILE_PAGE_SIZE = 12;

export const USER_LIST_PAGE_SIZE = 20;

export type FollowListKind = 'followers' | 'following';

export interface UpdateProfileInput {
  username?: string;
  profileName?: string;
  firstName?: string;
  lastName?: string;
  birthDate?: string | null;
}

export interface ProfileApi {
  getProfile: (username: string) => Promise<PublicProfile>;
  listRecipes: (username: string, page: number) => Promise<RecipePage>;
  follow: (username: string) => Promise<void>;
  unfollow: (username: string) => Promise<void>;
  listFollows: (username: string, kind: FollowListKind, page: number) => Promise<UserPage>;
  updateMe: (input: UpdateProfileInput) => Promise<Me>;
  setAvatar: (image: Blob) => Promise<Me>;
  removeAvatar: () => Promise<Me>;
  deleteAccount: () => Promise<void>;
}

const encode = (username: string): string => encodeURIComponent(username);

export const createProfileApi = (client: HttpClient): ProfileApi => ({
  getProfile: (username) => client.get<PublicProfile>(`/users/${encode(username)}`),
  listRecipes: (username, page) => client.get<RecipePage>(`/users/${encode(username)}/recipes`, { query: { page, limit: PROFILE_PAGE_SIZE } }),
  follow: (username) => client.put<void>(`/users/${encode(username)}/follow`),
  unfollow: (username) => client.delete<void>(`/users/${encode(username)}/follow`),
  listFollows: (username, kind, page) => client.get<UserPage>(`/users/${encode(username)}/${kind}`, { query: { page, limit: USER_LIST_PAGE_SIZE } }),
  updateMe: (input) => client.patch<Me>('/me', { body: input }),
  setAvatar: (image) => {
    const form = new FormData();
    form.append('image', image, 'avatar.jpg');
    return client.put<Me>('/me/avatar', { form });
  },
  removeAvatar: () => client.delete<Me>('/me/avatar'),
  deleteAccount: () => client.delete<void>('/me'),
});

export const defaultProfileApi = createProfileApi(apiClient);
