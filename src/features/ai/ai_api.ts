import { apiClient } from '../../api/api_client';
import type { HttpClient } from '../../api/http_client';
import type { RecipeContent } from '../recipes/recipe_types';

const DRAFT_PATH = '/ai/recipe-drafts';

const FILE_FIELD = 'file';

export interface AiApi {
  draftFromUrl: (url: string, signal?: AbortSignal) => Promise<RecipeContent>;
  draftFromText: (text: string, signal?: AbortSignal) => Promise<RecipeContent>;
  draftFromFile: (file: Blob, fileName: string, signal?: AbortSignal) => Promise<RecipeContent>;
}

export const createAiApi = (client: HttpClient): AiApi => ({
  draftFromUrl: (url, signal) => client.post<RecipeContent>(DRAFT_PATH, { body: { url }, ...(signal ? { signal } : {}) }),
  draftFromText: (text, signal) => client.post<RecipeContent>(DRAFT_PATH, { body: { text }, ...(signal ? { signal } : {}) }),
  draftFromFile: (file, fileName, signal) => {
    const form = new FormData();
    form.append(FILE_FIELD, file, fileName);
    return client.post<RecipeContent>(DRAFT_PATH, { form, ...(signal ? { signal } : {}) });
  },
});

export const defaultAiApi = createAiApi(apiClient);
