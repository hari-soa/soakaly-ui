import { useCallback, useEffect, useState } from 'react';
import { describeError } from '../../api/api_error';
import type { Pagination } from '../recipes/recipe_types';

export interface SearchResults<T> {
  items: T[];
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  hasMore: boolean;
  loadMore: () => void;
}

export const useSearch = <T,>(enabled: boolean, dependencyKey: string, fetchPage: (page: number) => Promise<{ data: T[]; pagination: Pagination }>): SearchResults<T> => {
  const [items, setItems] = useState<T[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      setItems([]);
      setPagination(null);
      setLoading(false);
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchPage(1)
      .then((page) => {
        if (!cancelled) {
          setItems(page.data);
          setPagination(page.pagination);
        }
      })
      .catch((caught: unknown) => !cancelled && setError(describeError(caught)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [enabled, dependencyKey]);

  const hasMore = pagination !== null && pagination.page < pagination.totalPages;

  const loadMore = useCallback(() => {
    if (!pagination || loadingMore) {
      return;
    }
    setLoadingMore(true);
    fetchPage(pagination.page + 1)
      .then((page) => {
        setItems((current) => [...current, ...page.data]);
        setPagination(page.pagination);
      })
      .catch((caught: unknown) => setError(describeError(caught)))
      .finally(() => setLoadingMore(false));
  }, [pagination, loadingMore, fetchPage]);

  return { items, loading, loadingMore, error, hasMore, loadMore };
};
