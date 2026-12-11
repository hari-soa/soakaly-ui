import type { Pagination, UserSummary } from '../recipes/recipe_types';

export interface PublicProfile extends UserSummary {
  followersCount: number;
  followingCount: number;
  recipesCount: number;
  isSelf: boolean;
}

export interface UserPage {
  data: UserSummary[];
  pagination: Pagination;
}
