import { apiClient } from '../../api/api_client';
import type { HttpClient } from '../../api/http_client';
import { POSTER_MAX_SIDE, resizeImage } from './image_tools';
import type { RecipeStore } from './recipe_store';
import { PAGE_SIZE } from './recipe_store';
import type { ImageChange, Recipe, RecipeInput, RecipePage } from './recipe_types';

const IMAGE_FIELD = 'image';

const applyImageChange = async (client: HttpClient, recipe: Recipe, change: ImageChange): Promise<Recipe> => {
  if (change.kind === 'keep') {
    return recipe;
  }
  if (change.kind === 'remove') {
    return recipe.imageUrl ? client.delete<Recipe>(`/recipes/${recipe.id}/image`) : recipe;
  }
  const form = new FormData();
  form.append(IMAGE_FIELD, await resizeImage(change.file, POSTER_MAX_SIDE), 'recipe.jpg');
  return client.put<Recipe>(`/recipes/${recipe.id}/image`, { form });
};

export const createApiRecipeStore = (client: HttpClient): RecipeStore => ({
  list: ({ categories, query, page, limit }) =>
    client.get<RecipePage>('/recipes', {
      query: { category: categories.join(','), q: query.trim(), page, limit: limit ?? PAGE_SIZE },
    }),
  get: (id) => client.get<Recipe>(`/recipes/${id}`),
  create: async (input: RecipeInput, image) => applyImageChange(client, await client.post<Recipe>('/recipes', { body: input }), image),
  update: async (id, input, image) => applyImageChange(client, await client.put<Recipe>(`/recipes/${id}`, { body: input }), image),
  remove: (id) => client.delete<void>(`/recipes/${id}`),
});

export const apiRecipeStore = createApiRecipeStore(apiClient);
