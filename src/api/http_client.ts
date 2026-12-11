import { ApiError } from './api_error';

export type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  query?: Record<string, QueryValue>;
  body?: unknown;
  form?: FormData;
  token?: string | null;
  signal?: AbortSignal;
}

export interface HttpClientSettings {
  baseUrl: string;
  getToken: () => string | null;
  onUnauthorized?: () => void;
  fetchImpl?: typeof fetch;
}

export interface HttpClient {
  get: <T>(path: string, options?: RequestOptions) => Promise<T>;
  post: <T>(path: string, options?: RequestOptions) => Promise<T>;
  put: <T>(path: string, options?: RequestOptions) => Promise<T>;
  patch: <T>(path: string, options?: RequestOptions) => Promise<T>;
  delete: <T>(path: string, options?: RequestOptions) => Promise<T>;
}

const buildQueryString = (query: Record<string, QueryValue> | undefined): string => {
  const params = new URLSearchParams();
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  });
  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
};

const readErrorBody = async (response: Response): Promise<ApiError> => {
  const payload = (await response.json().catch(() => null)) as { error?: { code?: string; message?: string; details?: unknown } } | null;
  return new ApiError(
    response.status,
    payload?.error?.code ?? 'UNKNOWN',
    payload?.error?.message ?? `Request failed with status ${response.status}`,
    payload?.error?.details ?? null,
  );
};

export const createHttpClient = ({ baseUrl, getToken, onUnauthorized, fetchImpl }: HttpClientSettings): HttpClient => {
  const send = async <T>(method: string, path: string, options: RequestOptions = {}): Promise<T> => {
    const token = options.token === undefined ? getToken() : options.token;
    const headers: Record<string, string> = { accept: 'application/json' };
    if (token) {
      headers.authorization = `Bearer ${token}`;
    }

    let body: BodyInit | undefined;
    if (options.form) {
      body = options.form;
    } else if (options.body !== undefined) {
      headers['content-type'] = 'application/json';
      body = JSON.stringify(options.body);
    }

    const execute = fetchImpl ?? fetch;
    let response: Response;
    try {
      response = await execute(`${baseUrl}${path}${buildQueryString(options.query)}`, {
        method,
        headers,
        ...(body === undefined ? {} : { body }),
        ...(options.signal ? { signal: options.signal } : {}),
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw error;
      }
      throw new ApiError(0, 'NETWORK', 'The server could not be reached');
    }

    if (!response.ok) {
      const apiError = await readErrorBody(response);
      if (response.status === 401 && token) {
        onUnauthorized?.();
      }
      throw apiError;
    }

    if (response.status === 204) {
      return undefined as T;
    }
    return (await response.json()) as T;
  };

  return {
    get: (path, options) => send('GET', path, options),
    post: (path, options) => send('POST', path, options),
    put: (path, options) => send('PUT', path, options),
    patch: (path, options) => send('PATCH', path, options),
    delete: (path, options) => send('DELETE', path, options),
  };
};
