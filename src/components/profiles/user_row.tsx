import { useState } from 'react';
import { Link } from 'react-router';
import type { ProfileApi } from '../../features/profiles/profile_api';
import type { UserSummary } from '../../features/recipes/recipe_types';
import { useAuth } from '../../features/auth/auth_context';
import { Avatar } from './avatar';
import { FollowButton } from './follow_button';
import { ROW, ROW_LINK, ROW_NAME, ROW_TEXT, ROW_USERNAME } from './user_row_styles';

export interface UserRowProps {
  user: UserSummary;
  api?: ProfileApi;
}

export const UserRow = ({ user, api }: UserRowProps) => {
  const { user: me } = useAuth();
  const [isFollowing, setIsFollowing] = useState(user.isFollowing);
  const isSelf = me?.id === user.id;

  return (
    <li className={ROW}>
      <Link to={`/u/${user.username}`} className={ROW_LINK}>
        <Avatar name={user.profileName} imageUrl={user.avatarUrl} />
        <span className={ROW_TEXT}>
          <span className={`${ROW_NAME} block`}>{user.profileName}</span>
          <span className={`${ROW_USERNAME} block`}>@{user.username}</span>
        </span>
      </Link>
      {isSelf ? null : <FollowButton username={user.username} isFollowing={isFollowing} onChange={setIsFollowing} small {...(api ? { api } : {})} />}
    </li>
  );
};
