export const PENDING_ID_PREFIX = 'pending_';

export const isPendingId = (id: string): boolean => id.startsWith(PENDING_ID_PREFIX);

export const newPendingId = (): string => `${PENDING_ID_PREFIX}${crypto.randomUUID()}`;
