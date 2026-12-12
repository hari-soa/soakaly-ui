import { useState } from 'react';
import { describeError } from '../../api/api_error';
import { defaultProfileApi } from '../../features/profiles/profile_api';
import type { ProfileApi } from '../../features/profiles/profile_api';
import { useAuth } from '../../features/auth/auth_context';
import { useOnlineStatus } from '../../features/offline/online_status';
import { Button, buttonClassName } from '../ui/button';
import { Link } from 'react-router';

export interface FollowButtonProps {
  username: string;
  isFollowing: boolean;
  onChange: (isFollowing: boolean) => void;
  onError?: (message: string) => void;
  small?: boolean;
  api?: ProfileApi;
}

export const FollowButton = ({ username, isFollowing, onChange, onError, small = false, api = defaultProfileApi }: FollowButtonProps) => {
  const { status } = useAuth();
  const [busy, setBusy] = useState(false);
  const online = useOnlineStatus();

  if (status !== 'signed_in') {
    return (
      <Link to="/sign-in" className={buttonClassName('primary', small)}>
        Follow
      </Link>
    );
  }

  const toggle = async () => {
    setBusy(true);
    try {
      if (isFollowing) {
        await api.unfollow(username);
      } else {
        await api.follow(username);
      }
      onChange(!isFollowing);
    } catch (caught) {
      onError?.(describeError(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button variant={isFollowing ? 'secondary' : 'primary'} small={small} loading={busy} disabled={!online} title={online ? undefined : 'Needs an internet connection'} onClick={toggle} aria-pressed={isFollowing} aria-label={`${isFollowing ? 'Unfollow' : 'Follow'} @${username}`}>
      {isFollowing ? 'Following' : 'Follow'}
    </Button>
  );
};
