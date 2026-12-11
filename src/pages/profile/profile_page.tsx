import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { describeError } from '../../api/api_error';
import { Avatar } from '../../components/profiles/avatar';
import { FollowButton } from '../../components/profiles/follow_button';
import { RecipeCard } from '../../components/recipes/recipe_card';
import { Button, buttonClassName } from '../../components/ui/button';
import { defaultProfileApi } from '../../features/profiles/profile_api';
import type { ProfileApi } from '../../features/profiles/profile_api';
import type { PublicProfile } from '../../features/profiles/profile_types';
import type { Pagination, RecipeSummary } from '../../features/recipes/recipe_types';
import { EMPTY, ERROR, GRID, HEADER, INFO, MORE, NAME, NAME_ROW, PAGE, SECTION_TITLE, SKELETON, STAT, STATS, STAT_LABEL, STAT_LINK, STAT_VALUE, USERNAME } from './profile_page_styles';

export interface ProfilePageProps {
  api?: ProfileApi;
}

export const ProfilePage = ({ api = defaultProfileApi }: ProfilePageProps) => {
  const { username = '' } = useParams();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setProfile(null);
    setRecipes([]);
    Promise.all([api.getProfile(username), api.listRecipes(username, 1)])
      .then(([loadedProfile, page]) => {
        if (!cancelled) {
          setProfile(loadedProfile);
          setRecipes(page.data);
          setPagination(page.pagination);
        }
      })
      .catch((caught: unknown) => !cancelled && setError(describeError(caught)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [api, username]);

  const loadMore = useCallback(() => {
    if (!pagination) {
      return;
    }
    setLoadingMore(true);
    api
      .listRecipes(username, pagination.page + 1)
      .then((page) => {
        setRecipes((current) => [...current, ...page.data]);
        setPagination(page.pagination);
      })
      .catch((caught: unknown) => setActionError(describeError(caught)))
      .finally(() => setLoadingMore(false));
  }, [api, username, pagination]);

  if (loading) {
    return (
      <div className={PAGE} aria-busy="true">
        <div className={GRID}>
          {[0, 1, 2].map((index) => (
            <div key={index} className={SKELETON} />
          ))}
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className={PAGE}>
        <p className={ERROR} role="alert">
          {error ?? 'This cook was not found.'}
        </p>
      </div>
    );
  }

  const hasMore = pagination !== null && pagination.page < pagination.totalPages;

  return (
    <div className={PAGE}>
      <header className={HEADER}>
        <Avatar name={profile.profileName} imageUrl={profile.avatarUrl} size="large" />
        <div className={INFO}>
          <div className={NAME_ROW}>
            <div>
              <h1 className={NAME}>{profile.profileName}</h1>
              <p className={USERNAME}>@{profile.username}</p>
            </div>
            {profile.isSelf ? (
              <Link to="/settings" className={buttonClassName('secondary', true)}>
                Edit profile
              </Link>
            ) : (
              <FollowButton
                username={profile.username}
                isFollowing={profile.isFollowing}
                onChange={(isFollowing) => setProfile((current) => (current ? { ...current, isFollowing, followersCount: current.followersCount + (isFollowing ? 1 : -1) } : current))}
                onError={setActionError}
                api={api}
              />
            )}
          </div>
          <div className={STATS}>
            <div className={STAT}>
              <span className={STAT_LABEL}>recipes</span>
              <span className={STAT_VALUE}>{profile.recipesCount}</span>
            </div>
            <Link to={`/u/${profile.username}/followers`} className={STAT_LINK}>
              <span className={STAT_LABEL}>followers</span>
              <span className={STAT_VALUE} aria-label={`${profile.followersCount} followers`}>
                {profile.followersCount}
              </span>
            </Link>
            <Link to={`/u/${profile.username}/following`} className={STAT_LINK}>
              <span className={STAT_LABEL}>following</span>
              <span className={STAT_VALUE} aria-label={`${profile.followingCount} following`}>
                {profile.followingCount}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {actionError ? (
        <p className={ERROR} role="alert">
          {actionError}
        </p>
      ) : null}

      <section aria-label="Recipes">
        <h2 className={SECTION_TITLE}>{profile.isSelf ? 'My recipes' : 'Recipes'}</h2>
        {recipes.length === 0 ? (
          <p className={EMPTY}>{profile.isSelf ? 'You have no recipe yet.' : 'No public recipe yet.'}</p>
        ) : (
          <div className={GRID}>
            {recipes.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </div>
        )}
        {hasMore ? (
          <div className={`${MORE} mt-6`}>
            <Button variant="secondary" onClick={loadMore} loading={loadingMore}>
              Show more
            </Button>
          </div>
        ) : null}
      </section>
    </div>
  );
};
