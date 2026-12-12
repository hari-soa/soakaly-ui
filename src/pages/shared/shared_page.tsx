import { Link } from 'react-router';
import { RecipeCard } from '../../components/recipes/recipe_card';
import { Button, buttonClassName } from '../../components/ui/button';
import { useAuth } from '../../features/auth/auth_context';
import { OnlineOnly } from '../../features/offline/online_only';
import { useOnlineStatus } from '../../features/offline/online_status';
import { defaultSharingApi } from '../../features/sharing/sharing_api';
import type { SharingApi } from '../../features/sharing/sharing_api';
import { useSearch } from '../../features/search/use_search';
import { EMPTY, EMPTY_HAND, ERROR, GRID, HAND, HEADER, MORE, PAGE, SKELETON, TEXT, TITLE } from './shared_page_styles';

export interface SharedPageProps {
  api?: SharingApi;
}

export const SharedPage = ({ api = defaultSharingApi }: SharedPageProps) => {
  const { status } = useAuth();
  const online = useOnlineStatus();
  const signedIn = status === 'signed_in';
  const shared = useSearch(signedIn, 'shared', (page) => api.listSharedWithMe(page));

  if (status === 'loading') {
    return <p className={TEXT}>Loading...</p>;
  }

  if (!online) {
    return (
      <div className={PAGE}>
        <div className={HEADER}>
          <p className={HAND}>from other cooks</p>
          <h1 className={TITLE}>Shared with me</h1>
        </div>
        <OnlineOnly what="Shared recipes">{null}</OnlineOnly>
      </div>
    );
  }

  return (
    <div className={PAGE}>
      <div className={HEADER}>
        <p className={HAND}>from other cooks</p>
        <h1 className={TITLE}>Shared with me</h1>
        <p className={TEXT}>Recipes that other cooks sent you appear here.</p>
      </div>

      {!signedIn ? (
        <div className={EMPTY}>
          <p className={EMPTY_HAND}>sign in to see them</p>
          <Link to="/sign-in" className={buttonClassName('primary')}>
            Sign in
          </Link>
        </div>
      ) : shared.loading ? (
        <div className={GRID} aria-busy="true" aria-label="Loading shared recipes">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className={SKELETON} />
          ))}
        </div>
      ) : shared.error ? (
        <p className={ERROR} role="alert">
          {shared.error}
        </p>
      ) : shared.items.length === 0 ? (
        <div className={EMPTY}>
          <p className={EMPTY_HAND}>nothing yet</p>
          <p className={TEXT}>When a cook shares a recipe with your username, you will find it here.</p>
        </div>
      ) : (
        <div className={GRID}>
          {shared.items.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} showOwner />
          ))}
        </div>
      )}

      {shared.hasMore ? (
        <div className={MORE}>
          <Button variant="secondary" onClick={shared.loadMore} loading={shared.loadingMore}>
            Show more
          </Button>
        </div>
      ) : null}
    </div>
  );
};
