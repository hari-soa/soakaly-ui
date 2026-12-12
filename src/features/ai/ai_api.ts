import { apiClient } from '../../api/api_client';
import type { HttpClient } from '../../api/http_client';
import type { RecipeContent } from '../recipes/recipe_types';
import type { AiLanguage } from './ai_language';

const DRAFT_PATH = '/ai/recipe-drafts';

const FILE_FIELD = 'file';

const LANGUAGE_FIELD = 'language';

export interface AiApi {
  draftFromUrl: (url: string, language: AiLanguage, signal?: AbortSignal) => Promise<RecipeContent>;
  draftFromText: (text: string, language: AiLanguage, signal?: AbortSignal) => Promise<RecipeContent>;
  draftFromFile: (file: Blob, fileName: string, language: AiLanguage, signal?: AbortSignal) => Promise<RecipeContent>;
}

export const createAiApi = (client: HttpClient): AiApi => ({
  draftFromUrl: (url, language, signal) => client.post<RecipeContent>(DRAFT_PATH, { body: { url, language }, ...(signal ? { signal } : {}) }),
  draftFromText: (text, language, signal) => client.post<RecipeContent>(DRAFT_PATH, { body: { text, language }, ...(signal ? { signal } : {}) }),
  draftFromFile: (file, fileName, language, signal) => {
    const form = new FormData();
    form.append(LANGUAGE_FIELD, language);
    form.append(FILE_FIELD, file, fileName);
    return client.post<RecipeContent>(DRAFT_PATH, { form, ...(signal ? { signal } : {}) });
  },
});

export const defaultAiApi = createAiApi(apiClient);
