import { isApiError, UserFacingError } from '../../api/api_error';

export class OfflineError extends UserFacingError {
  constructor() {
    super('You are offline. Connect to the internet to do this.');
    this.name = 'OfflineError';
  }
}

export class NotAvailableOfflineError extends UserFacingError {
  constructor() {
    super('This recipe is not available offline. Open it once while you are online.');
    this.name = 'NotAvailableOfflineError';
  }
}

export const isNetworkError = (error: unknown): boolean => isApiError(error) && error.status === 0 && error.code === 'NETWORK';
