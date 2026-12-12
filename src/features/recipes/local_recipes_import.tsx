import { useState } from 'react';
import { describeError } from '../../api/api_error';
import { Button } from '../../components/ui/button';
import { apiRecipeStore } from './api_recipe_store';
import { dataUrlToBlob } from './image_tools';
import { readLocalRecipes, writeLocalRecipes } from './local_recipe_store';
import { IMPORT_ACTIONS, IMPORT_CARD, IMPORT_ERROR, IMPORT_TEXT, IMPORT_TITLE } from './local_recipes_import_styles';
import type { Recipe, RecipeInput } from './recipe_types';

export interface LocalRecipesImportProps {
  onDone: () => void;
}

const toRecipeInput = (recipe: Recipe): RecipeInput => ({
  title: recipe.title,
  category: recipe.category,
  servings: recipe.servings,
  prepTimeMinutes: recipe.prepTimeMinutes,
  ingredients: recipe.ingredients,
  steps: recipe.steps,
  sourceUrl: recipe.sourceUrl,
  notes: recipe.notes ?? null,
  visibility: recipe.visibility,
});

const toImageChange = (recipe: Recipe) => (recipe.imageUrl?.startsWith('data:') ? ({ kind: 'replace', file: dataUrlToBlob(recipe.imageUrl) } as const) : ({ kind: 'keep' } as const));

export const LocalRecipesImport = ({ onDone }: LocalRecipesImportProps) => {
  const [pending, setPending] = useState<Recipe[]>(() => readLocalRecipes());
  const [busy, setBusy] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (pending.length === 0 || dismissed) {
    return null;
  }

  const moveAll = async () => {
    setBusy(true);
    setError(null);
    let remaining = pending;
    try {
      for (const recipe of pending) {
        await apiRecipeStore.create(toRecipeInput(recipe), toImageChange(recipe));
        remaining = remaining.filter((entry) => entry.id !== recipe.id);
        writeLocalRecipes(remaining);
      }
      setPending([]);
      onDone();
    } catch (caught) {
      setPending(remaining);
      setError(describeError(caught));
    } finally {
      setBusy(false);
    }
  };

  const count = pending.length;
  const noun = count === 1 ? 'recipe' : 'recipes';

  return (
    <section className={IMPORT_CARD} aria-label="Recipes saved on this device">
      <div className="space-y-1">
        <h2 className={IMPORT_TITLE}>
          {count} {noun} saved on this device
        </h2>
        <p className={IMPORT_TEXT}>Add {count === 1 ? 'it' : 'them'} to your account to find {count === 1 ? 'it' : 'them'} on every device.</p>
        {error ? (
          <p className={IMPORT_ERROR} role="alert">
            {error}
          </p>
        ) : null}
      </div>
      <div className={IMPORT_ACTIONS}>
        <Button onClick={moveAll} loading={busy}>
          Add to my account
        </Button>
        <Button variant="ghost" onClick={() => setDismissed(true)} disabled={busy}>
          Not now
        </Button>
      </div>
    </section>
  );
};
