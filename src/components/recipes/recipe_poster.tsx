import { POSTER, POSTER_EMPTY, POSTER_IMAGE, POSTER_INITIAL } from './recipe_poster_styles';

export interface RecipePosterProps {
  title: string;
  imageUrl: string | null;
  className?: string;
}

export const RecipePoster = ({ title, imageUrl, className = '' }: RecipePosterProps) => (
  <div className={`${POSTER} ${className}`}>
    {imageUrl ? (
      <img src={imageUrl} alt={title} className={POSTER_IMAGE} loading="lazy" />
    ) : (
      <div className={POSTER_EMPTY} role="img" aria-label={`${title}, no picture yet`}>
        <span className={POSTER_INITIAL} aria-hidden="true">
          {title.trim().charAt(0).toUpperCase() || '?'}
        </span>
      </div>
    )}
  </div>
);
