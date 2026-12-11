const trimTrailingSlash = (value: string): string => value.replace(/\/+$/, '');

export const API_URL = trimTrailingSlash(import.meta.env.VITE_API_URL ?? 'http://localhost:3000');

export const API_BASE_PATH = `${API_URL}/api/v1`;

export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '';

export const APPLE_CLIENT_ID: string = import.meta.env.VITE_APPLE_CLIENT_ID ?? '';

export const APPLE_REDIRECT_URI: string = import.meta.env.VITE_APPLE_REDIRECT_URI ?? '';
