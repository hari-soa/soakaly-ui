import { Link } from 'react-router';
import { categoryLabel } from '../../features/recipes/categories';
import { formatDuration, formatServings } from '../../features/recipes/format_recipe';
import type { RecipeSummary } from '../../features/recipes/recipe_types';
import { CARD, CARD_BADGE, CARD_BODY, CARD_CATEGORY, CARD_META, CARD_POSTER, CARD_TITLE } from './recipe_card_styles';
import { RecipePoster } from './recipe_poster';

export interface RecipeCardProps {
  recipe: RecipeSummary;
  showOwner?: boolean;
}

export const RecipeCard = ({ recipe, showOwner = false }: RecipeCardProps) => {
  const duration = formatDuration(recipe.prepTimeMinutes);
  const servings = formatServings(recipe.servings);

  return (
    <Link to={`/recipes/${recipe.id}`} className={CARD}>
      <RecipePoster title={recipe.title} imageUrl={recipe.imageUrl} className={CARD_POSTER} />
      <div className={CARD_BODY}>
        <p className={CARD_CATEGORY}>{categoryLabel(recipe.category)}</p>
        <h3 className={CARD_TITLE}>{recipe.title}</h3>
        <div className={CARD_META}>
          {duration ? <span>{duration}</span> : null}
          {servings ? <span>{servings}</span> : null}
          {recipe.visibility === 'public' ? <span className={CARD_BADGE}>Public</span> : null}
        </div>
        {showOwner && recipe.owner ? <p className={CARD_META}>by @{recipe.owner.username}</p> : null}
      </div>
    </Link>
  );
};
