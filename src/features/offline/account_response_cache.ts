import type { ResponseCache } from '../../api/http_client';
import { readCachedMe, readCachedResponse, writeCachedResponse } from './offline_storage';

export const accountResponseCache: ResponseCache = {
  shouldCache: (path) => {
    const me = readCachedMe();
    if (!me) {
      return false;
    }
    const scope = `/users/${encodeURIComponent(me.username)}`;
    return path === scope || path.startsWith(`${scope}/`);
  },
  read: readCachedResponse,
  write: writeCachedResponse,
};
