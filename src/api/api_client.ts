import { API_BASE_PATH } from '../config/env';
import { accountResponseCache } from '../features/offline/account_response_cache';
import { createHttpClient } from './http_client';
import { clearToken, readToken } from './session_token';

export const apiClient = createHttpClient({
  baseUrl: API_BASE_PATH,
  getToken: readToken,
  onUnauthorized: clearToken,
  cache: accountResponseCache,
});
