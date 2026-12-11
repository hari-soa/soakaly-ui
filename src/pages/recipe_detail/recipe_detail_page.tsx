import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { describeError } from '../../api/api_error';
import { apiClient } from '../../api/api_client';
import { RecipePoster } from '../../components/recipes/recipe_poster';
import { Button, buttonClassName } from '../../components/ui/button';
import { useAuth } from '../../features/auth/auth_context';
import { categoryLabel } from '../../features/recipes/categories';
import { formatDuration, formatHost, formatServings } from '../../features/recipes/format_recipe';
import type { Recipe } from '../../features/recipes/recipe_types';
import { useRecipeStoreFor } from '../../features/recipes/use_recipe_store';
import {
  ACTIONS,
  BADGE_PUBLIC,
  BODY,
  CARD,
  CARD_TITLE,
  CONFIRM,
  CONFIRM_TEXT,
  ERROR,
  HAND,
  HERO,
  HERO_BODY,
  HERO_POSTER,
  INGREDIENT,
  INGREDIENTS,
  INGREDIENT_QUANTITY,
  META,
  META_PILL,
  OWNER,
  PAGE,
  SOURCE,
  SOURCE_LINK,
  STEP,
  STEPS,
  STEP_NUMBER,
  STEP_TEXT,
  TITLE,
} from './recipe_detail_page_styles';

export const RecipeDetailPage = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { status } = useAuth();
  const store = useRecipeStoreFor(id);
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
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

  if (error || !recipe) {
    return (
      <div className={PAGE}>
        <p className={ERROR} role="alert">
          {error ?? 'This recipe was not found.'}
        </p>
        <Link to="/" className={SOURCE_LINK}>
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

  const duration = formatDuration(recipe.prepTimeMinutes);
  const servings = formatServings(recipe.servings);

  return (
    <article className={PAGE}>
      <section className={HERO}>
        <RecipePoster title={recipe.title} imageUrl={recipe.imageUrl} className={HERO_POSTER} />
        <div className={HERO_BODY}>
          <p className={HAND}>{categoryLabel(recipe.category)}</p>
          <h1 className={TITLE}>{recipe.title}</h1>
          <div className={META}>
            {duration ? <span className={META_PILL}>{duration}</span> : null}
            {servings ? <span className={META_PILL}>{servings}</span> : null}
            {recipe.isOwner && recipe.visibility === 'public' ? <span className={BADGE_PUBLIC}>Public</span> : null}
          </div>
          {recipe.owner ? (
            <Link to={`/u/${recipe.owner.username}`} className={OWNER}>
              by @{recipe.owner.username}
            </Link>
          ) : null}
          {recipe.sourceUrl ? (
            <p className={SOURCE}>
              Source:{' '}
              <a href={recipe.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className={SOURCE_LINK}>
                {formatHost(recipe.sourceUrl)}
              </a>
            </p>
          ) : null}
          {error ? (
            <p className={ERROR} role="alert">
              {error}
            </p>
          ) : null}
          {confirmingDelete ? (
            <div className={CONFIRM} role="alertdialog" aria-label="Delete this recipe">
              <span className={CONFIRM_TEXT}>Delete this recipe for good?</span>
              <Button variant="danger" small onClick={handleDelete} loading={busy}>
                Yes, delete it
              </Button>
              <Button variant="ghost" small onClick={() => setConfirmingDelete(false)} disabled={busy}>
                Keep it
              </Button>
            </div>
          ) : (
            <div className={ACTIONS}>
              {recipe.isOwner ? (
                <>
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
              )}
            </div>
          )}
        </div>
      </section>

      <section className={BODY}>
        <div className={CARD}>
          <h2 className={CARD_TITLE}>Ingredients</h2>
          <ul className={INGREDIENTS}>
            {recipe.ingredients.map((ingredient, index) => (
              <li key={`${ingredient.name}_${index}`} className={INGREDIENT}>
                <span className={INGREDIENT_QUANTITY}>{ingredient.quantity ?? ''}</span>
                <span>{ingredient.name}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className={CARD}>
          <h2 className={CARD_TITLE}>Preparation</h2>
          <ol className={STEPS}>
            {recipe.steps.map((step, index) => (
              <li key={index} className={STEP}>
                <span className={STEP_NUMBER} aria-hidden="true">
                  {index + 1}
                </span>
                <p className={STEP_TEXT}>{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </article>
  );
};
