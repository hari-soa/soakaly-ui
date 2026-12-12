import type { ReactNode } from 'react';
import { NOTICE } from './online_only_styles';
import { useOnlineStatus } from './online_status';

export interface OnlineOnlyProps {
  what: string;
  children: ReactNode;
}

export const OnlineOnly = ({ what, children }: OnlineOnlyProps) => {
  const online = useOnlineStatus();
  if (online) {
    return <>{children}</>;
  }
  return (
    <p role="status" className={NOTICE}>
      {what} needs an internet connection.
    </p>
  );
};
