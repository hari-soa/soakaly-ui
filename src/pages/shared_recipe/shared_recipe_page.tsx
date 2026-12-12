import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { describeError } from '../../api/api_error';
import { RecipeArticle } from '../../components/recipes/recipe_article';
import { buttonClassName } from '../../components/ui/button';
import { useAuth } from '../../features/auth/auth_context';
import type { Recipe } from '../../features/recipes/recipe_types';
import { defaultSharingApi } from '../../features/sharing/sharing_api';
import type { SharingApi } from '../../features/sharing/sharing_api';
import { BANNER, BANNER_TEXT, ERROR, LINK, PAGE } from './shared_recipe_page_styles';

export interface SharedRecipePageProps {
  api?: SharingApi;
}

export const SharedRecipePage = ({ api = defaultSharingApi }: SharedRecipePageProps) => {
  const { token = '' } = useParams();
  const { status } = useAuth();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .openShared(token)
      .then((loaded) => !cancelled && setRecipe(loaded))
      .catch((caught: unknown) => !cancelled && setError(describeError(caught)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [api, token]);

  if (loading) {
    return <p className="text-ink-soft">Opening the recipe...</p>;
  }

  if (!recipe) {
    return (
      <div className={PAGE}>
        <p className={ERROR} role="alert">
          {error ?? 'This link does not work any more.'}
        </p>
        <Link to="/" className={LINK}>
          Go to Soakaly
        </Link>
      </div>
    );
  }

  return (
    <article className={PAGE}>
      <div className={BANNER}>
        <span className={BANNER_TEXT}>{recipe.owner ? `@${recipe.owner.username} shared this recipe with you.` : 'A cook shared this recipe with you.'}</span>
        {status === 'signed_in' ? null : (
          <Link to="/sign-in" className={buttonClassName('primary', true)}>
            Join Soakaly
          </Link>
        )}
      </div>
      <RecipeArticle recipe={recipe} />
    </article>
  );
};
