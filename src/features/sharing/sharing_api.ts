import { apiClient } from '../../api/api_client';
import type { HttpClient } from '../../api/http_client';
import type { Recipe, RecipePage, UserSummary } from '../recipes/recipe_types';

export const SHARED_PAGE_SIZE = 12;

export interface SharingApi {
  createLink: (recipeId: string) => Promise<string>;
  revokeLink: (recipeId: string) => Promise<void>;
  listShares: (recipeId: string) => Promise<UserSummary[]>;
  shareWith: (recipeId: string, usernames: string[]) => Promise<UserSummary[]>;
  unshare: (recipeId: string, username: string) => Promise<void>;
  listSharedWithMe: (page: number) => Promise<RecipePage>;
  openShared: (token: string) => Promise<Recipe>;
}

export const createSharingApi = (client: HttpClient): SharingApi => ({
  createLink: async (recipeId) => (await client.put<{ url: string }>(`/recipes/${recipeId}/share-link`)).url,
  revokeLink: (recipeId) => client.delete<void>(`/recipes/${recipeId}/share-link`),
  listShares: async (recipeId) => (await client.get<{ data: UserSummary[] }>(`/recipes/${recipeId}/shares`)).data,
  shareWith: async (recipeId, usernames) => (await client.post<{ data: UserSummary[] }>(`/recipes/${recipeId}/shares`, { body: { usernames } })).data,
  unshare: (recipeId, username) => client.delete<void>(`/recipes/${recipeId}/shares/${encodeURIComponent(username)}`),
  listSharedWithMe: (page) => client.get<RecipePage>('/recipes/shared-with-me', { query: { page, limit: SHARED_PAGE_SIZE } }),
  openShared: (token) => client.get<Recipe>(`/shared/${encodeURIComponent(token)}`),
});

export const defaultSharingApi = createSharingApi(apiClient);
