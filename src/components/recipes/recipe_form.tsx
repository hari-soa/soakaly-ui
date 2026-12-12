import { useEffect, useId, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { CATEGORIES } from '../../features/recipes/categories';
import { validateForm } from '../../features/recipes/recipe_form_state';
import type { RecipeFormErrors, RecipeFormState } from '../../features/recipes/recipe_form_state';
import { KEEP_IMAGE } from '../../features/recipes/recipe_types';
import type { ImageChange } from '../../features/recipes/recipe_types';
import { PlusIcon } from '../icons/icons';
import { Button } from '../ui/button';
import { Field } from '../ui/field';
import { RecipePoster } from './recipe_poster';
import {
  ACTIONS,
  CATEGORY_GRID,
  CATEGORY_OPTION,
  CATEGORY_OPTION_ACTIVE,
  FILE_INPUT,
  FIELD_ERROR,
  FORM,
  FORM_ERROR,
  INGREDIENT_ROW,
  INPUT,
  LABEL,
  LIST,
  NOTES_OPTIONAL,
  PICTURE_ACTIONS,
  PICTURE_PREVIEW,
  PICTURE_ROW,
  ROW_REMOVE,
  SECTION,
  SECTION_HAND,
  SECTION_TITLE,
  STEP_NUMBER,
  STEP_ROW,
  TWO_COLUMNS,
  VISIBILITY,
  VISIBILITY_TEXT,
} from './recipe_form_styles';

export interface RecipeFormProps {
  initial: RecipeFormState;
  initialImageUrl: string | null;
  canChooseVisibility: boolean;
  submitLabel: string;
  submitting: boolean;
  error: string | null;
  onSubmit: (state: RecipeFormState, image: ImageChange) => void;
  onCancel: () => void;
}

export const RecipeForm = ({ initial, initialImageUrl, canChooseVisibility, submitLabel, submitting, error, onSubmit, onCancel }: RecipeFormProps) => {
  const [state, setState] = useState(initial);
  const [image, setImage] = useState<ImageChange>(KEEP_IMAGE);
  const [pickedPreview, setPickedPreview] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const fileInputId = useId();

  const errors: RecipeFormErrors = useMemo(() => validateForm(state), [state]);

  useEffect(() => {
    if (image.kind !== 'replace') {
      setPickedPreview(null);
      return;
    }
    const url = URL.createObjectURL(image.file);
    setPickedPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const update = <K extends keyof RecipeFormState>(key: K, value: RecipeFormState[K]) => setState((current) => ({ ...current, [key]: value }));

  const previewUrl = image.kind === 'remove' ? null : (pickedPreview ?? initialImageUrl);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setShowErrors(true);
    if (Object.keys(errors).length === 0) {
      onSubmit(state, image);
    }
  };

  return (
    <form className={FORM} onSubmit={handleSubmit} noValidate>
      <section className={SECTION}>
        <p className={SECTION_HAND}>the dish</p>
        <Field label="Title" value={state.title} maxLength={120} onChange={(event) => update('title', event.target.value)} placeholder="Grandma's apple tart" error={showErrors ? errors.title : undefined} required />
        <div className="space-y-2">
          <span className={LABEL} id={`${fileInputId}_label`}>
            Picture of the result
          </span>
          <div className={PICTURE_ROW}>
            <RecipePoster title={state.title || 'New recipe'} imageUrl={previewUrl} className={PICTURE_PREVIEW} />
            <div className={PICTURE_ACTIONS}>
              <label htmlFor={fileInputId} className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-paper px-4 py-2 text-sm font-semibold hover:bg-paper-deep">
                <PlusIcon className="size-4" />
                {previewUrl ? 'Change picture' : 'Add a picture'}
              </label>
              <input
                id={fileInputId}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className={FILE_INPUT}
                aria-labelledby={`${fileInputId}_label`}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    setImage({ kind: 'replace', file });
                  }
                  event.target.value = '';
                }}
              />
              {previewUrl ? (
                <Button variant="ghost" small onClick={() => setImage({ kind: 'remove' })}>
                  Remove picture
                </Button>
              ) : null}
            </div>
          </div>
        </div>
        <div className="space-y-2">
          <span className={LABEL}>Category</span>
          <div className={CATEGORY_GRID} role="radiogroup" aria-label="Category">
            {CATEGORIES.map(({ slug, label }) => (
              <button key={slug} type="button" role="radio" aria-checked={state.category === slug} className={`${CATEGORY_OPTION} ${state.category === slug ? CATEGORY_OPTION_ACTIVE : ''}`} onClick={() => update('category', slug)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className={TWO_COLUMNS}>
          <Field label="Servings" optional inputMode="numeric" value={state.servings} onChange={(event) => update('servings', event.target.value)} placeholder="4" error={showErrors ? errors.servings : undefined} />
          <Field label="Preparation time (minutes)" optional inputMode="numeric" value={state.prepTimeMinutes} onChange={(event) => update('prepTimeMinutes', event.target.value)} placeholder="45" error={showErrors ? errors.prepTimeMinutes : undefined} />
        </div>
      </section>

      <section className={SECTION}>
        <p className={SECTION_HAND}>what you need</p>
        <h2 className={SECTION_TITLE}>Ingredients</h2>
        <div className={LIST}>
          {state.ingredients.map((ingredient, index) => (
            <div key={index} className={INGREDIENT_ROW}>
              <input
                className={INPUT}
                aria-label={`Quantity of ingredient ${index + 1}`}
                value={ingredient.quantity ?? ''}
                maxLength={40}
                placeholder="200 g"
                onChange={(event) => update('ingredients', state.ingredients.map((entry, position) => (position === index ? { ...entry, quantity: event.target.value } : entry)))}
              />
              <input
                className={INPUT}
                aria-label={`Name of ingredient ${index + 1}`}
                value={ingredient.name}
                maxLength={120}
                placeholder="Flour"
                onChange={(event) => update('ingredients', state.ingredients.map((entry, position) => (position === index ? { ...entry, name: event.target.value } : entry)))}
              />
              <button type="button" className={ROW_REMOVE} aria-label={`Remove ingredient ${index + 1}`} disabled={state.ingredients.length === 1} onClick={() => update('ingredients', state.ingredients.filter((_, position) => position !== index))}>
                <PlusIcon className="size-5 rotate-45" />
              </button>
            </div>
          ))}
        </div>
        {showErrors && errors.ingredients ? (
          <p className={FIELD_ERROR} role="alert">
            {errors.ingredients}
          </p>
        ) : null}
        <Button variant="secondary" small onClick={() => update('ingredients', [...state.ingredients, { name: '', quantity: '' }])}>
          <PlusIcon className="size-4" />
          Add an ingredient
        </Button>
      </section>

      <section className={SECTION}>
        <p className={SECTION_HAND}>how to do it</p>
        <h2 className={SECTION_TITLE}>Preparation</h2>
        <div className={LIST}>
          {state.steps.map((step, index) => (
            <div key={index} className={STEP_ROW}>
              <span className={STEP_NUMBER} aria-hidden="true">
                {index + 1}
              </span>
              <textarea
                className={INPUT}
                rows={2}
                aria-label={`Step ${index + 1}`}
                value={step}
                maxLength={2000}
                placeholder="Describe this step"
                onChange={(event) => update('steps', state.steps.map((entry, position) => (position === index ? event.target.value : entry)))}
              />
              <button type="button" className={`${ROW_REMOVE} mt-1`} aria-label={`Remove step ${index + 1}`} disabled={state.steps.length === 1} onClick={() => update('steps', state.steps.filter((_, position) => position !== index))}>
                <PlusIcon className="size-5 rotate-45" />
              </button>
            </div>
          ))}
        </div>
        {showErrors && errors.steps ? (
          <p className={FIELD_ERROR} role="alert">
            {errors.steps}
          </p>
        ) : null}
        <Button variant="secondary" small onClick={() => update('steps', [...state.steps, ''])}>
          <PlusIcon className="size-4" />
          Add a step
        </Button>
      </section>

      <section className={SECTION}>
        <p className={SECTION_HAND}>good to know</p>
        <h2 className={SECTION_TITLE}>
          Notes <span className={NOTES_OPTIONAL}>(optional)</span>
        </h2>
        <textarea
          className={INPUT}
          rows={3}
          aria-label="Notes"
          value={state.notes}
          maxLength={2000}
          placeholder="Tips, variations, how to keep it"
          onChange={(event) => update('notes', event.target.value)}
        />
      </section>

      {canChooseVisibility ? (
        <section className={SECTION}>
          <label className={VISIBILITY}>
            <input type="checkbox" className="mt-1 size-5 accent-terracotta" checked={state.visibility === 'public'} onChange={(event) => update('visibility', event.target.checked ? 'public' : 'private')} />
            <span>
              <span className={LABEL}>Make this recipe public</span>
              <span className={VISIBILITY_TEXT}>Anyone can find it in search and on your profile. Otherwise only you, and the people you share it with, can read it.</span>
            </span>
          </label>
        </section>
      ) : null}

      {error ? (
        <p className={FORM_ERROR} role="alert">
          {error}
        </p>
      ) : null}

      <div className={ACTIONS}>
        <Button type="submit" loading={submitting}>
          {submitLabel}
        </Button>
        <Button variant="ghost" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
      </div>
    </form>
  );
};
