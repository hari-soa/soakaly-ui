import { apiClient } from '../../api/api_client';
import type { HttpClient } from '../../api/http_client';
import type { UserPage } from '../profiles/profile_types';
import type { RecipePage } from '../recipes/recipe_types';

export const SEARCH_PAGE_SIZE = 12;

export interface SearchApi {
  searchUsers: (query: string, page: number) => Promise<UserPage>;
  searchRecipes: (query: string, categories: string[], page: number) => Promise<RecipePage>;
}

export const createSearchApi = (client: HttpClient): SearchApi => ({
  searchUsers: (query, page) => client.get<UserPage>('/search/users', { query: { q: query.trim(), page, limit: SEARCH_PAGE_SIZE } }),
  searchRecipes: (query, categories, page) =>
    client.get<RecipePage>('/search/recipes', { query: { q: query.trim(), category: categories.join(','), page, limit: SEARCH_PAGE_SIZE } }),
});

export const defaultSearchApi = createSearchApi(apiClient);
