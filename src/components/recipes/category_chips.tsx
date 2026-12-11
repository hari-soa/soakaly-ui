import { CATEGORIES } from '../../features/recipes/categories';
import { CHIP, CHIP_ACTIVE, CHIPS } from './category_chips_styles';

export interface CategoryChipsProps {
  selected: string[];
  onChange: (selected: string[]) => void;
  label?: string;
}

export const CategoryChips = ({ selected, onChange, label = 'Categories' }: CategoryChipsProps) => {
  const toggle = (slug: string) => onChange(selected.includes(slug) ? selected.filter((entry) => entry !== slug) : [...selected, slug]);

  return (
    <div className={CHIPS} role="group" aria-label={label}>
      <button type="button" className={`${CHIP} ${selected.length === 0 ? CHIP_ACTIVE : ''}`} aria-pressed={selected.length === 0} onClick={() => onChange([])}>
        All
      </button>
      {CATEGORIES.map(({ slug, label: categoryName }) => (
        <button key={slug} type="button" className={`${CHIP} ${selected.includes(slug) ? CHIP_ACTIVE : ''}`} aria-pressed={selected.includes(slug)} onClick={() => toggle(slug)}>
          {categoryName}
        </button>
      ))}
    </div>
  );
};
