import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { describeError } from '../../api/api_error';
import { RecipeForm } from '../../components/recipes/recipe_form';
import { useAuth } from '../../features/auth/auth_context';
import { emptyForm, formFromContent, toRecipeInput } from '../../features/recipes/recipe_form_state';
import type { RecipeFormState } from '../../features/recipes/recipe_form_state';
import type { ImageChange, Recipe, RecipeContent } from '../../features/recipes/recipe_types';
import { useRecipeStoreFor } from '../../features/recipes/use_recipe_store';
import { ERROR, HAND, HEADER, IMPORT_HINT, IMPORT_LINK, PAGE, TEXT, TITLE } from './recipe_editor_page_styles';

interface EditorLocationState {
  draft?: RecipeContent;
}

export const RecipeEditorPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { status } = useAuth();
  const store = useRecipeStoreFor(id);
  const draft = (location.state as EditorLocationState | null)?.draft;
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      return;
    }
    let cancelled = false;
    store
      .get(id)
      .then((loaded) => !cancelled && setRecipe(loaded))
      .catch((caught: unknown) => !cancelled && setLoadError(describeError(caught)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id, store]);

  if (status === 'loading' || loading) {
    return <p className={TEXT}>Opening the recipe...</p>;
  }

  if (loadError || (id && recipe && !recipe.isOwner)) {
    return (
      <div className={PAGE}>
        <p className={ERROR} role="alert">
          {loadError ?? 'Only the owner can edit this recipe.'}
        </p>
        <Link to="/" className={IMPORT_LINK}>
          Back to my recipes
        </Link>
      </div>
    );
  }

  const initial: RecipeFormState = recipe ? formFromContent(recipe, recipe.visibility) : draft ? formFromContent(draft) : emptyForm();

  const handleSubmit = async (state: RecipeFormState, image: ImageChange) => {
    setSubmitting(true);
    setSaveError(null);
    try {
      const input = toRecipeInput(state);
      const saved = recipe ? await store.update(recipe.id, input, image) : await store.create(input, image);
      navigate(`/recipes/${saved.id}`, { replace: true });
    } catch (caught) {
      setSaveError(describeError(caught));
      setSubmitting(false);
    }
  };

  return (
    <div className={PAGE}>
      <div className={HEADER}>
        <p className={HAND}>{recipe ? 'edit your page' : draft ? 'written by the AI, check it' : 'a new page'}</p>
        <h1 className={TITLE}>{recipe ? 'Edit recipe' : draft ? 'Review the recipe' : 'New recipe'}</h1>
        {draft && !recipe ? <p className={TEXT}>Read the AI draft and fix anything that looks wrong before saving it.</p> : null}
      </div>
      {!recipe && !draft ? (
        <div className={IMPORT_HINT}>
          <span>Have a link, a photo or a video of the recipe?</span>
          <Link to="/recipes/import" className={IMPORT_LINK}>
            Let the AI write it
          </Link>
        </div>
      ) : null}
      <RecipeForm
        initial={initial}
        initialImageUrl={recipe?.imageUrl ?? null}
        canChooseVisibility={status === 'signed_in'}
        submitLabel={recipe ? 'Save changes' : 'Save recipe'}
        submitting={submitting}
        error={saveError}
        onSubmit={handleSubmit}
        onCancel={() => navigate(recipe ? `/recipes/${recipe.id}` : '/')}
      />
    </div>
  );
};
