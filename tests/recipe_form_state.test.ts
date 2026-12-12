import { describe, expect, it } from 'vitest';
import { emptyForm, formFromContent, toRecipeInput, validateForm } from '../src/features/recipes/recipe_form_state';

const filled = () => ({
  ...emptyForm(),
  title: '  Apple tart ',
  category: 'pastry',
  servings: '6',
  prepTimeMinutes: '45',
  ingredients: [
    { name: ' Apples ', quantity: ' 4 ' },
    { name: '', quantity: '10 g' },
    { name: 'Butter', quantity: '' },
  ],
  steps: [' Slice. ', '', 'Bake.'],
});

describe('recipe form state', () => {
  it('starts with one empty row of each kind', () => {
    const form = emptyForm();
    expect(form.ingredients).toHaveLength(1);
    expect(form.steps).toEqual(['']);
    expect(form.visibility).toBe('private');
  });

  it('turns a form into a clean input', () => {
    expect(toRecipeInput(filled())).toEqual({
      title: 'Apple tart',
      category: 'pastry',
      servings: 6,
      prepTimeMinutes: 45,
      ingredients: [
        { name: 'Apples', quantity: '4' },
        { name: 'Butter', quantity: null },
      ],
      steps: ['Slice.', 'Bake.'],
      sourceUrl: null,
      notes: null,
      visibility: 'private',
    });
  });

  it('trims the notes and keeps them empty when blank', () => {
    expect(toRecipeInput({ ...filled(), notes: '  Better the next day.  ' }).notes).toBe('Better the next day.');
    expect(toRecipeInput({ ...filled(), notes: '   ' }).notes).toBeNull();
  });

  it('fills the notes of a form from a recipe, also from one saved before the notes existed', () => {
    const content = { title: 'Tart', category: 'pastry', servings: null, prepTimeMinutes: null, ingredients: [{ name: 'Apples', quantity: null }], steps: ['Bake.'], sourceUrl: null };
    expect(formFromContent({ ...content, notes: 'Serve warm.' }).notes).toBe('Serve warm.');
    expect(formFromContent(content).notes).toBe('');
    expect(formFromContent({ ...content, notes: null }).notes).toBe('');
  });

  it('keeps empty numbers as null', () => {
    const input = toRecipeInput({ ...filled(), servings: '', prepTimeMinutes: ' ' });
    expect(input.servings).toBeNull();
    expect(input.prepTimeMinutes).toBeNull();
  });

  it('accepts a complete form', () => {
    expect(validateForm(filled())).toEqual({});
  });

  it('reports every missing part', () => {
    expect(validateForm(emptyForm())).toEqual({
      title: expect.any(String),
      ingredients: expect.any(String),
      steps: expect.any(String),
    });
  });

  it.each([
    ['servings', '0'],
    ['servings', '101'],
    ['servings', 'abc'],
    ['servings', '2.5'],
    ['prepTimeMinutes', '-5'],
    ['prepTimeMinutes', '20000'],
  ])('rejects %s = %s', (field, value) => {
    expect(validateForm({ ...filled(), [field]: value })).toHaveProperty(field);
  });

  it('fills a form from a recipe or a draft', () => {
    const form = formFromContent({ title: 'Soup', category: 'meal', servings: null, prepTimeMinutes: 30, ingredients: [{ name: 'Leek', quantity: null }], steps: ['Boil.'], sourceUrl: 'https://example.test' }, 'public');
    expect(form).toMatchObject({ title: 'Soup', servings: '', prepTimeMinutes: '30', sourceUrl: 'https://example.test', visibility: 'public' });
    expect(form.ingredients).toEqual([{ name: 'Leek', quantity: '' }]);
  });
});
