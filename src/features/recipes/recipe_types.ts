export type Visibility = 'private' | 'public';

export interface Ingredient {
  name: string;
  quantity: string | null;
}

export interface UserSummary {
  id: string;
  username: string;
  profileName: string;
  avatarUrl: string | null;
  isFollowing: boolean;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface RecipeContent {
  title: string;
  category: string;
  servings: number | null;
  prepTimeMinutes: number | null;
  ingredients: Ingredient[];
  steps: string[];
  sourceUrl: string | null;
  notes?: string | null;
}

export interface RecipeInput extends RecipeContent {
  visibility: Visibility;
}

export interface RecipeSummary {
  id: string;
  title: string;
  imageUrl: string | null;
  category: string;
  servings: number | null;
  prepTimeMinutes: number | null;
  visibility: Visibility;
  owner: UserSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface Recipe extends RecipeSummary {
  ingredients: Ingredient[];
  steps: string[];
  sourceUrl: string | null;
  notes?: string | null;
  isOwner: boolean;
  shareUrl: string | null;
}

export interface RecipePage {
  data: RecipeSummary[];
  pagination: Pagination;
}

export interface RecipeFilters {
  categories: string[];
  query: string;
  page: number;
  limit?: number;
}

export type ImageChange = { kind: 'keep' } | { kind: 'remove' } | { kind: 'replace'; file: Blob };

export const KEEP_IMAGE: ImageChange = { kind: 'keep' };
