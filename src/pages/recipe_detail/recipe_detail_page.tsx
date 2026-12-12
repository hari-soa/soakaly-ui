import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { apiClient } from '../../api/api_client';
import { describeError } from '../../api/api_error';
import { RecipeArticle } from '../../components/recipes/recipe_article';
import { Button, buttonClassName } from '../../components/ui/button';
import { useAuth } from '../../features/auth/auth_context';
import { isLocalId } from '../../features/recipes/local_recipe_store';
import type { Recipe } from '../../features/recipes/recipe_types';
import { isPendingId } from '../../features/offline/pending_ids';
import { useOnlineStatus } from '../../features/offline/online_status';
import { useRecipeStoreFor } from '../../features/recipes/use_recipe_store';
import { ShareSheet } from '../../features/sharing/share_sheet';
import { CONFIRM, CONFIRM_TEXT, ERROR, PAGE } from './recipe_detail_page_styles';

export const RecipeDetailPage = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { status } = useAuth();
  const online = useOnlineStatus();
  const store = useRecipeStoreFor(id);
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    store
      .get(id)
      .then((loaded) => !cancelled && setRecipe(loaded))
      .catch((caught: unknown) => !cancelled && setError(describeError(caught)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id, store]);

  if (loading || status === 'loading') {
    return <p className="text-ink-soft">Opening the recipe...</p>;
  }

  if (!recipe) {
    return (
      <div className={PAGE}>
        <p className={ERROR} role="alert">
          {error ?? 'This recipe was not found.'}
        </p>
        <Link to="/" className="font-semibold text-terracotta hover:underline">
          Back to my recipes
        </Link>
      </div>
    );
  }

  const handleDelete = async () => {
    setBusy(true);
    try {
      await store.remove(recipe.id);
      navigate('/', { replace: true });
    } catch (caught) {
      setError(describeError(caught));
      setBusy(false);
      setConfirmingDelete(false);
    }
  };

  const handleCopy = async () => {
    setBusy(true);
    try {
      const copy = await apiClient.post<Recipe>(`/recipes/${recipe.id}/copy`);
      navigate(`/recipes/${copy.id}`);
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setBusy(false);
    }
  };

  const notice = error ? (
    <p className={ERROR} role="alert">
      {error}
    </p>
  ) : null;

  const actions = confirmingDelete ? (
    <div className={CONFIRM} role="alertdialog" aria-label="Delete this recipe">
      <span className={CONFIRM_TEXT}>Delete this recipe for good?</span>
      <Button variant="danger" small onClick={handleDelete} loading={busy}>
        Yes, delete it
      </Button>
      <Button variant="ghost" small onClick={() => setConfirmingDelete(false)} disabled={busy}>
        Keep it
      </Button>
    </div>
  ) : recipe.isOwner ? (
    <>
      {isLocalId(recipe.id) || isPendingId(recipe.id) ? null : (
        <Button small onClick={() => setSharing(true)} disabled={!online} title={online ? undefined : 'Sharing needs an internet connection'}>
          Share
        </Button>
      )}
      <Link to={`/recipes/${recipe.id}/edit`} className={buttonClassName('secondary', true)}>
        Edit
      </Link>
      <Button variant="danger" small onClick={() => setConfirmingDelete(true)}>
        Delete
      </Button>
    </>
  ) : status === 'signed_in' ? (
    <Button variant="secondary" small onClick={handleCopy} loading={busy}>
      Add to my recipes
    </Button>
  ) : (
    <Link to="/sign-in" className={buttonClassName('secondary', true)}>
      Sign in to save a copy
    </Link>
  );

  return (
    <article className={PAGE}>
      <RecipeArticle recipe={recipe} notice={notice} actions={actions} />
      {sharing ? <ShareSheet recipe={recipe} onClose={() => setSharing(false)} onRecipeChange={setRecipe} /> : null}
    </article>
  );
};
