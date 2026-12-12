import { BANNER, BANNER_BUTTON } from './offline_banner_styles';
import { usePendingCount } from './offline_queue';
import { useOnlineStatus } from './online_status';
import { dismissDroppedChanges, useDroppedChanges } from './sync_report';

export const OfflineBanner = () => {
  const online = useOnlineStatus();
  const pending = usePendingCount();
  const dropped = useDroppedChanges();

  if (!online) {
    return (
      <p role="status" className={BANNER}>
        You are offline. Your recipes stay available and your changes are sent when the connection is back
        {pending > 0 ? ` (${pending} waiting)` : ''}. Search, sharing, follows, AI import and sign in need a connection.
      </p>
    );
  }
  if (pending > 0) {
    return (
      <p role="status" className={BANNER}>
        Sending your offline changes...
      </p>
    );
  }
  if (dropped > 0) {
    return (
      <p role="alert" className={BANNER}>
        {dropped === 1 ? '1 offline change was' : `${dropped} offline changes were`} not applied because the recipe was changed or removed elsewhere later.{' '}
        <button type="button" className={BANNER_BUTTON} onClick={dismissDroppedChanges}>
          Dismiss
        </button>
      </p>
    );
  }
  return null;
};
