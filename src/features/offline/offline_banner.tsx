import { BANNER } from './offline_banner_styles';
import { useOnlineStatus } from './online_status';

export const OfflineBanner = () => {
  const online = useOnlineStatus();
  if (online) {
    return null;
  }
  return (
    <p role="status" className={BANNER}>
      You are offline. Your recipes stay available. Search, sharing, follows, AI import and sign in need a connection.
    </p>
  );
};
