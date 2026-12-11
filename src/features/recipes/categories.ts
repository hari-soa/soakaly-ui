export interface CategoryOption {
  slug: string;
  label: string;
}

export const CATEGORIES: CategoryOption[] = [
  { slug: 'drinks', label: 'Drinks' },
  { slug: 'pastry', label: 'Pastry' },
  { slug: 'viennoiserie', label: 'Viennoiserie' },
  { slug: 'meal', label: 'Meal' },
  { slug: 'starter', label: 'Starter' },
  { slug: 'dessert', label: 'Dessert' },
  { slug: 'bread', label: 'Bread' },
  { slug: 'sauce', label: 'Sauce' },
  { slug: 'snack', label: 'Snack' },
  { slug: 'other', label: 'Other' },
];

export const DEFAULT_CATEGORY = 'meal';

export const categoryLabel = (slug: string): string => CATEGORIES.find((category) => category.slug === slug)?.label ?? 'Other';
