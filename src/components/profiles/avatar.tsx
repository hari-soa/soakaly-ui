import { AVATAR, AVATAR_IMAGE, AVATAR_LARGE, AVATAR_MEDIUM, AVATAR_SILHOUETTE, AVATAR_SMALL } from './avatar_styles';

export type AvatarSize = 'small' | 'medium' | 'large';

const SIZE_STYLES: Record<AvatarSize, string> = {
  small: AVATAR_SMALL,
  medium: AVATAR_MEDIUM,
  large: AVATAR_LARGE,
};

export interface AvatarProps {
  name: string;
  imageUrl: string | null;
  size?: AvatarSize;
}

export const Avatar = ({ name, imageUrl, size = 'medium' }: AvatarProps) => (
  <span className={`${AVATAR} ${SIZE_STYLES[size]}`}>
    {imageUrl ? (
      <img src={imageUrl} alt={`Photo of ${name}`} className={AVATAR_IMAGE} />
    ) : (
      <svg viewBox="0 0 24 24" fill="currentColor" className={AVATAR_SILHOUETTE} role="img" aria-label={`${name} has no photo yet`}>
        <circle cx="12" cy="8" r="4.2" />
        <path d="M3.5 21c.6-4.7 3.9-7.2 8.5-7.2s7.9 2.5 8.5 7.2z" />
      </svg>
    )}
  </span>
);
