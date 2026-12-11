import { useState } from 'react';
import { Link } from 'react-router';
import { CategoryChips } from '../../components/recipes/category_chips';
import { RecipeCard } from '../../components/recipes/recipe_card';
import { PlusIcon } from '../../components/icons/icons';
import { Button, buttonClassName } from '../../components/ui/button';
import { useAuth } from '../../features/auth/auth_context';
import { LocalRecipesImport } from '../../features/recipes/local_recipes_import';
import { useRecipeLibrary } from '../../features/recipes/use_recipe_library';
import { useRecipeStore } from '../../features/recipes/use_recipe_store';
import { EMPTY, EMPTY_HAND, EMPTY_TEXT, ERROR, GRID, GUEST_LINK, GUEST_NOTE, HAND, HEADER, MORE, NEW_LINK, PAGE, SEARCH, SKELETON, TITLE } from './home_page_styles';

const SKELETON_COUNT = 4;

export const HomePage = () => {
  const { status } = useAuth();
  const store = useRecipeStore();
  const [categories, setCategories] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const library = useRecipeLibrary(store, categories, query, reloadKey);
  const isFiltering = categories.length > 0 || query.trim() !== '';

  if (status === 'loading') {
    return <p className="text-ink-soft">Opening your notebook...</p>;
  }

  return (
    <div className={PAGE}>
      <div className={HEADER}>
        <div>
          <p className={HAND}>{status === 'signed_in' ? 'your notebook' : 'your notebook, on this device'}</p>
          <h1 className={TITLE}>My recipes</h1>
        </div>
        <Link to="/recipes/new" className={NEW_LINK}>
          <PlusIcon className="size-5" />
          New recipe
        </Link>
      </div>

      {status === 'signed_in' ? <LocalRecipesImport onDone={() => setReloadKey((key) => key + 1)} /> : null}

      {status === 'guest' ? (
        <p className={GUEST_NOTE}>
          You are not signed in, so your recipes stay on this device.{' '}
          <Link to="/sign-in" className={GUEST_LINK}>
            Sign in
          </Link>{' '}
          to keep them everywhere.
        </p>
      ) : null}

      <input type="search" className={SEARCH} placeholder="Search a title or an ingredient" aria-label="Search my recipes" value={query} onChange={(event) => setQuery(event.target.value)} />
      <CategoryChips selected={categories} onChange={setCategories} />

      {library.error ? (
        <p className={ERROR} role="alert">
          {library.error}
        </p>
      ) : null}

      {library.loading ? (
        <div className={GRID} aria-busy="true" aria-label="Loading recipes">
          {Array.from({ length: SKELETON_COUNT }, (_, index) => (
            <div key={index} className={SKELETON} />
          ))}
        </div>
      ) : library.recipes.length === 0 && !library.error ? (
        <div className={EMPTY}>
          <p className={EMPTY_HAND}>{isFiltering ? 'nothing here' : 'a blank page'}</p>
          <p className={EMPTY_TEXT}>{isFiltering ? 'No recipe matches this search. Try another word or category.' : 'Write your first recipe, or let the AI write it from a link, a photo or a video.'}</p>
          {isFiltering ? null : (
            <Link to="/recipes/new" className={buttonClassName('primary')}>
              Add my first recipe
            </Link>
          )}
        </div>
      ) : (
        <div className={GRID}>
          {library.recipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      )}

      {library.hasMore ? (
        <div className={MORE}>
          <Button variant="secondary" onClick={library.loadMore} loading={library.loadingMore}>
            Show more
          </Button>
        </div>
      ) : null}
    </div>
  );
};
