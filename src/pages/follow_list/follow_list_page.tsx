import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { describeError } from '../../api/api_error';
import { UserRow } from '../../components/profiles/user_row';
import { Button } from '../../components/ui/button';
import { defaultProfileApi } from '../../features/profiles/profile_api';
import type { FollowListKind, ProfileApi } from '../../features/profiles/profile_api';
import type { Pagination, UserSummary } from '../../features/recipes/recipe_types';
import { BACK, EMPTY, ERROR, HEADER, LIST, MORE, PAGE, TITLE } from './follow_list_page_styles';

export interface FollowListPageProps {
  api?: ProfileApi;
}

const isKind = (value: string | undefined): value is FollowListKind => value === 'followers' || value === 'following';

export const FollowListPage = ({ api = defaultProfileApi }: FollowListPageProps) => {
  const { username = '', kind } = useParams();
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isKind(kind)) {
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .listFollows(username, kind, 1)
      .then((page) => {
        if (!cancelled) {
          setUsers(page.data);
          setPagination(page.pagination);
        }
      })
      .catch((caught: unknown) => !cancelled && setError(describeError(caught)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [api, username, kind]);

  if (!isKind(kind)) {
    return <Navigate to={`/u/${username}`} replace />;
  }

  const loadMore = () => {
    if (!pagination) {
      return;
    }
    setLoadingMore(true);
    api
      .listFollows(username, kind, pagination.page + 1)
      .then((page) => {
        setUsers((current) => [...current, ...page.data]);
        setPagination(page.pagination);
      })
      .catch((caught: unknown) => setError(describeError(caught)))
      .finally(() => setLoadingMore(false));
  };

  const hasMore = pagination !== null && pagination.page < pagination.totalPages;

  return (
    <div className={PAGE}>
      <header className={HEADER}>
        <Link to={`/u/${username}`} className={BACK}>
          @{username}
        </Link>
        <h1 className={TITLE}>{kind === 'followers' ? 'Followers' : 'Following'}</h1>
      </header>
      {error ? (
        <p className={ERROR} role="alert">
          {error}
        </p>
      ) : null}
      {loading ? (
        <p className="text-ink-soft">Loading...</p>
      ) : users.length === 0 && !error ? (
        <p className={EMPTY}>{kind === 'followers' ? 'Nobody follows this cook yet.' : 'This cook does not follow anybody yet.'}</p>
      ) : (
        <ul className={LIST}>
          {users.map((user) => (
            <UserRow key={user.id} user={user} api={api} />
          ))}
        </ul>
      )}
      {hasMore ? (
        <div className={MORE}>
          <Button variant="secondary" onClick={loadMore} loading={loadingMore}>
            Show more
          </Button>
        </div>
      ) : null}
    </div>
  );
};
