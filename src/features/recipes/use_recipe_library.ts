import { useCallback, useEffect, useState } from 'react';
import { describeError } from '../../api/api_error';
import { useDebouncedValue } from '../../hooks/use_debounced_value';
import type { RecipeStore } from './recipe_store';
import type { Pagination, RecipeSummary } from './recipe_types';

const QUERY_DELAY_MS = 300;

export interface RecipeLibrary {
  recipes: RecipeSummary[];
  pagination: Pagination | null;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  hasMore: boolean;
  loadMore: () => void;
}

export const useRecipeLibrary = (store: RecipeStore, categories: string[], query: string, reloadKey = 0): RecipeLibrary => {
  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debouncedQuery = useDebouncedValue(query, QUERY_DELAY_MS);
  const categoryKey = categories.join(',');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    store
      .list({ categories: categoryKey ? categoryKey.split(',') : [], query: debouncedQuery, page: 1 })
      .then((page) => {
        if (!cancelled) {
          setRecipes(page.data);
          setPagination(page.pagination);
        }
      })
      .catch((caught: unknown) => !cancelled && setError(describeError(caught)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [store, categoryKey, debouncedQuery, reloadKey]);

  const hasMore = pagination !== null && pagination.page < pagination.totalPages;

  const loadMore = useCallback(() => {
    if (!pagination || loadingMore || pagination.page >= pagination.totalPages) {
      return;
    }
    setLoadingMore(true);
    store
      .list({ categories: categoryKey ? categoryKey.split(',') : [], query: debouncedQuery, page: pagination.page + 1 })
      .then((page) => {
        setRecipes((current) => [...current, ...page.data]);
        setPagination(page.pagination);
      })
      .catch((caught: unknown) => setError(describeError(caught)))
      .finally(() => setLoadingMore(false));
  }, [store, pagination, loadingMore, categoryKey, debouncedQuery]);

  return { recipes, pagination, loading, loadingMore, error, hasMore, loadMore };
};
