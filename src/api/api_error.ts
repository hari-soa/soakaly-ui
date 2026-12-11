export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;

  constructor(status: number, code: string, message: string, details: unknown = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export class UserFacingError extends Error {}

export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError;

export const describeError = (error: unknown): string => {
  if (isApiError(error)) {
    return error.message;
  }
  if (error instanceof UserFacingError) {
    return error.message;
  }
  return 'Something went wrong. Check your connection and try again.';
};
