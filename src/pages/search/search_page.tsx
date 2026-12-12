import { useSearchParams } from 'react-router';
import { useEffect, useState } from 'react';
import { UserRow } from '../../components/profiles/user_row';
import { CategoryChips } from '../../components/recipes/category_chips';
import { RecipeCard } from '../../components/recipes/recipe_card';
import { Button } from '../../components/ui/button';
import { defaultSearchApi } from '../../features/search/search_api';
import type { SearchApi } from '../../features/search/search_api';
import { useSearch } from '../../features/search/use_search';
import { OnlineOnly } from '../../features/offline/online_only';
import { useOnlineStatus } from '../../features/offline/online_status';
import { useDebouncedValue } from '../../hooks/use_debounced_value';
import { EMPTY, EMPTY_HAND, EMPTY_TEXT, ERROR, GRID, HAND, HEADER, LIST, MORE, PAGE, SEARCH, SKELETON, TAB, TAB_ACTIVE, TABS, TITLE } from './search_page_styles';

const QUERY_DELAY_MS = 350;

type Tab = 'recipes' | 'cooks';

export interface SearchPageProps {
  api?: SearchApi;
}

export const SearchPage = ({ api = defaultSearchApi }: SearchPageProps) => {
  const online = useOnlineStatus();
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'cooks' ? 'cooks' : 'recipes';
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [categories, setCategories] = useState<string[]>([]);
  const debounced = useDebouncedValue(query.trim(), QUERY_DELAY_MS);
  const hasQuery = debounced.length > 0;
  const categoryKey = categories.join(',');

  useEffect(() => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (debounced) {
          next.set('q', debounced);
        } else {
          next.delete('q');
        }
        return next;
      },
      { replace: true },
    );
  }, [debounced, setParams]);

  const recipes = useSearch(tab === 'recipes' && hasQuery, `${debounced}|${categoryKey}`, (page) => api.searchRecipes(debounced, categories, page));
  const cooks = useSearch(tab === 'cooks' && hasQuery, debounced, (page) => api.searchUsers(debounced, page));

  const selectTab = (next: Tab) =>
    setParams(
      (current) => {
        const updated = new URLSearchParams(current);
        updated.set('tab', next);
        return updated;
      },
      { replace: true },
    );

  const results = tab === 'recipes' ? recipes : cooks;

  if (!online) {
    return (
      <div className={PAGE}>
        <div className={HEADER}>
          <p className={HAND}>find inspiration</p>
          <h1 className={TITLE}>Discover</h1>
        </div>
        <OnlineOnly what="Search">{null}</OnlineOnly>
      </div>
    );
  }

  return (
    <div className={PAGE}>
      <div className={HEADER}>
        <p className={HAND}>find inspiration</p>
        <h1 className={TITLE}>Discover</h1>
      </div>

      <input type="search" className={SEARCH} placeholder={tab === 'recipes' ? 'Search public recipes by title or ingredient' : 'Search cooks by username or name'} aria-label="Search" value={query} onChange={(event) => setQuery(event.target.value)} autoFocus />

      <div className={TABS} role="tablist" aria-label="What to search">
        {(['recipes', 'cooks'] as const).map((id) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={`${TAB} ${tab === id ? TAB_ACTIVE : ''}`} onClick={() => selectTab(id)}>
            {id === 'recipes' ? 'Recipes' : 'Cooks'}
          </button>
        ))}
      </div>

      {tab === 'recipes' ? <CategoryChips selected={categories} onChange={setCategories} /> : null}

      {results.error ? (
        <p className={ERROR} role="alert">
          {results.error}
        </p>
      ) : null}

      {!hasQuery ? (
        <div className={EMPTY}>
          <p className={EMPTY_HAND}>what are you craving?</p>
          <p className={EMPTY_TEXT}>Type a dish or an ingredient to find public recipes, or a name to find cooks to follow.</p>
        </div>
      ) : results.loading ? (
        <div className={GRID} aria-busy="true" aria-label="Searching">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className={SKELETON} />
          ))}
        </div>
      ) : results.items.length === 0 && !results.error ? (
        <div className={EMPTY}>
          <p className={EMPTY_HAND}>nothing found</p>
          <p className={EMPTY_TEXT}>No result for &ldquo;{debounced}&rdquo;. Try another word.</p>
        </div>
      ) : tab === 'recipes' ? (
        <div className={GRID}>
          {recipes.items.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} showOwner />
          ))}
        </div>
      ) : (
        <ul className={LIST}>
          {cooks.items.map((user) => (
            <UserRow key={user.id} user={user} />
          ))}
        </ul>
      )}

      {results.hasMore ? (
        <div className={MORE}>
          <Button variant="secondary" onClick={results.loadMore} loading={results.loadingMore}>
            Show more
          </Button>
        </div>
      ) : null}
    </div>
  );
};
