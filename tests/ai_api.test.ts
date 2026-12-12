import { describe, expect, it, vi } from 'vitest';
import type { HttpClient } from '../src/api/http_client';
import { createAiApi } from '../src/features/ai/ai_api';

const setup = () => {
  const post = vi.fn(async (_path: string, _options?: unknown) => ({ title: 'Soup' }));
  const client = { post } as unknown as HttpClient;
  return { api: createAiApi(client), post };
};

describe('ai api', () => {
  it('sends a link as json', async () => {
    const { api, post } = setup();
    await api.draftFromUrl('https://example.test/soup', 'en');
    expect(post).toHaveBeenCalledWith('/ai/recipe-drafts', { body: { url: 'https://example.test/soup', language: 'en' } });
  });

  it('sends a text as json and forwards the abort signal', async () => {
    const { api, post } = setup();
    const signal = new AbortController().signal;
    await api.draftFromText('Boil the leeks for twenty minutes.', 'fr', signal);
    expect(post).toHaveBeenCalledWith('/ai/recipe-drafts', { body: { text: 'Boil the leeks for twenty minutes.', language: 'fr' }, signal });
  });

  it('sends a file as form data', async () => {
    const { api, post } = setup();
    await api.draftFromFile(new Blob(['x'], { type: 'image/png' }), 'dish.png', 'fr');
    const options = post.mock.calls[0]?.[1] as { form: FormData };
    const sent = options.form.get('file') as File;
    expect(sent.name).toBe('dish.png');
    expect(options.form.get('language')).toBe('fr');
  });
});
