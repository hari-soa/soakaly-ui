import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { categoryLabel } from '../../features/recipes/categories';
import { formatDuration, formatHost, formatServings } from '../../features/recipes/format_recipe';
import type { Recipe } from '../../features/recipes/recipe_types';
import { RecipePoster } from './recipe_poster';
import {
  ACTIONS,
  BADGE_PUBLIC,
  BODY,
  CARD,
  CARD_TITLE,
  NOTES_CARD,
  NOTES_TEXT,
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
  SOURCE,
  SOURCE_LINK,
  STEP,
  STEPS,
  STEP_NUMBER,
  STEP_TEXT,
  TITLE,
} from './recipe_article_styles';

export interface RecipeArticleProps {
  recipe: Recipe;
  actions?: ReactNode;
  notice?: ReactNode;
}

export const RecipeArticle = ({ recipe, actions, notice }: RecipeArticleProps) => {
  const duration = formatDuration(recipe.prepTimeMinutes);
  const servings = formatServings(recipe.servings);

  return (
    <>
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
          {notice}
          {actions ? <div className={ACTIONS}>{actions}</div> : null}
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

      {recipe.notes ? (
        <section className={NOTES_CARD}>
          <h2 className={CARD_TITLE}>Notes</h2>
          <p className={NOTES_TEXT}>{recipe.notes}</p>
        </section>
      ) : null}
    </>
  );
};
