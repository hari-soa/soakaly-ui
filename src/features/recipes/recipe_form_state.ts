import { DEFAULT_CATEGORY } from './categories';
import type { Ingredient, RecipeContent, RecipeInput, Visibility } from './recipe_types';

export interface RecipeFormState {
  title: string;
  category: string;
  servings: string;
  prepTimeMinutes: string;
  ingredients: Ingredient[];
  steps: string[];
  sourceUrl: string | null;
  notes: string;
  visibility: Visibility;
}

export interface RecipeFormErrors {
  title?: string;
  servings?: string;
  prepTimeMinutes?: string;
  ingredients?: string;
  steps?: string;
}

const MAX_SERVINGS = 100;
const MAX_PREP_MINUTES = 10080;

export const emptyForm = (): RecipeFormState => ({
  title: '',
  category: DEFAULT_CATEGORY,
  servings: '',
  prepTimeMinutes: '',
  ingredients: [{ name: '', quantity: '' }],
  steps: [''],
  sourceUrl: null,
  notes: '',
  visibility: 'private',
});

export const formFromContent = (content: RecipeContent, visibility: Visibility = 'private'): RecipeFormState => ({
  title: content.title,
  category: content.category,
  servings: content.servings === null ? '' : String(content.servings),
  prepTimeMinutes: content.prepTimeMinutes === null ? '' : String(content.prepTimeMinutes),
  ingredients: content.ingredients.length > 0 ? content.ingredients.map((ingredient) => ({ name: ingredient.name, quantity: ingredient.quantity ?? '' })) : [{ name: '', quantity: '' }],
  steps: content.steps.length > 0 ? [...content.steps] : [''],
  sourceUrl: content.sourceUrl,
  notes: content.notes ?? '',
  visibility,
});

const parseWhole = (value: string): number | null => {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  return /^\d+$/.test(trimmed) ? Number(trimmed) : Number.NaN;
};

const filledIngredients = (state: RecipeFormState): Ingredient[] =>
  state.ingredients
    .map((ingredient) => ({ name: ingredient.name.trim(), quantity: ingredient.quantity?.trim() || null }))
    .filter((ingredient) => ingredient.name);

const filledSteps = (state: RecipeFormState): string[] => state.steps.map((step) => step.trim()).filter(Boolean);

export const validateForm = (state: RecipeFormState): RecipeFormErrors => {
  const errors: RecipeFormErrors = {};
  const servings = parseWhole(state.servings);
  const prepTime = parseWhole(state.prepTimeMinutes);

  if (!state.title.trim()) {
    errors.title = 'Give your recipe a title';
  }
  if (servings !== null && (Number.isNaN(servings) || servings < 1 || servings > MAX_SERVINGS)) {
    errors.servings = `Use a number from 1 to ${MAX_SERVINGS}`;
  }
  if (prepTime !== null && (Number.isNaN(prepTime) || prepTime > MAX_PREP_MINUTES)) {
    errors.prepTimeMinutes = 'Use a number of minutes';
  }
  if (filledIngredients(state).length === 0) {
    errors.ingredients = 'Add at least one ingredient';
  }
  if (filledSteps(state).length === 0) {
    errors.steps = 'Add at least one step';
  }
  return errors;
};

export const toRecipeInput = (state: RecipeFormState): RecipeInput => ({
  title: state.title.trim(),
  category: state.category,
  servings: parseWhole(state.servings),
  prepTimeMinutes: parseWhole(state.prepTimeMinutes),
  ingredients: filledIngredients(state),
  steps: filledSteps(state),
  sourceUrl: state.sourceUrl,
  notes: state.notes.trim() || null,
  visibility: state.visibility,
});
