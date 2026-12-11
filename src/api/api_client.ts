import { API_BASE_PATH } from '../config/env';
import { createHttpClient } from './http_client';
import { clearToken, readToken } from './session_token';

export const apiClient = createHttpClient({
  baseUrl: API_BASE_PATH,
  getToken: readToken,
  onUnauthorized: clearToken,
});
