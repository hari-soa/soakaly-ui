import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { describeError } from '../../api/api_error';
import { PlusIcon } from '../../components/icons/icons';
import { Button } from '../../components/ui/button';
import { normalizeUsername } from '../auth/username_rules';
import type { Recipe, UserSummary } from '../recipes/recipe_types';
import { defaultSharingApi } from './sharing_api';
import type { SharingApi } from './sharing_api';
import {
  CHIP,
  CHIPS,
  CHIP_REMOVE,
  CLOSE,
  ERROR,
  HAND,
  HEADER,
  HINT,
  LINK_BOX,
  LINK_INPUT,
  OVERLAY,
  PANEL,
  PUBLIC_NOTE,
  ROW_ACTIONS,
  SECTION,
  SECTION_TITLE,
  SHARED_LIST,
  SHARED_ROW,
  STATUS,
  TITLE,
  USER_FORM,
  USER_INPUT,
} from './share_sheet_styles';

const MAX_USERNAMES = 20;

export interface ShareSheetProps {
  recipe: Recipe;
  onClose: () => void;
  onRecipeChange: (recipe: Recipe) => void;
  api?: SharingApi;
}

export const ShareSheet = ({ recipe, onClose, onRecipeChange, api = defaultSharingApi }: ShareSheetProps) => {
  const [link, setLink] = useState<string | null>(recipe.shareUrl);
  const [shares, setShares] = useState<UserSummary[]>([]);
  const [pending, setPending] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    let cancelled = false;
    api
      .listShares(recipe.id)
      .then((users) => !cancelled && setShares(users))
      .catch((caught: unknown) => !cancelled && setError(describeError(caught)));
    return () => {
      cancelled = true;
    };
  }, [api, recipe.id]);

  useEffect(() => {
    panel.current?.focus();
    const handleKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setBusy(false);
    }
  };

  const createLink = () =>
    run(async () => {
      const url = await api.createLink(recipe.id);
      setLink(url);
      onRecipeChange({ ...recipe, shareUrl: url });
    });

  const revokeLink = () =>
    run(async () => {
      await api.revokeLink(recipe.id);
      setLink(null);
      setCopied(false);
      onRecipeChange({ ...recipe, shareUrl: null });
    });

  const copyLink = async () => {
    if (!link) {
      return;
    }
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setError('Copying is not allowed here. Select the link and copy it by hand.');
    }
  };

  const shareNative = async () => {
    if (!link) {
      return;
    }
    try {
      await navigator.share({ title: recipe.title, url: link });
    } catch {
      return;
    }
  };

  const addPending = (event: FormEvent) => {
    event.preventDefault();
    const names = draft
      .split(/[\s,]+/)
      .map((name) => normalizeUsername(name.replace(/^@/, '')))
      .filter(Boolean);
    const next = Array.from(new Set([...pending, ...names])).filter((name) => !shares.some((share) => share.username === name));
    setPending(next.slice(0, MAX_USERNAMES));
    setDraft('');
  };

  const sendShares = () =>
    run(async () => {
      const added = await api.shareWith(recipe.id, pending);
      setShares((current) => [...current.filter((share) => !added.some((user) => user.id === share.id)), ...added]);
      setPending([]);
    });

  const removeShare = (username: string) =>
    run(async () => {
      await api.unshare(recipe.id, username);
      setShares((current) => current.filter((share) => share.username !== username));
    });

  return (
    <div className={OVERLAY} onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div ref={panel} className={PANEL} role="dialog" aria-modal="true" aria-label={`Share ${recipe.title}`} tabIndex={-1}>
        <div className={HEADER}>
          <div>
            <p className={HAND}>share the recipe</p>
            <h2 className={TITLE}>{recipe.title}</h2>
          </div>
          <button type="button" className={CLOSE} onClick={onClose} aria-label="Close">
            <PlusIcon className="size-5 rotate-45" />
          </button>
        </div>

        {error ? (
          <p className={ERROR} role="alert">
            {error}
          </p>
        ) : null}

        <section className={SECTION} aria-label="Share with cooks">
          <h3 className={SECTION_TITLE}>With other cooks</h3>
          <p className={HINT}>Type their usernames. They will find the recipe in their Shared tab.</p>
          <form className={USER_FORM} onSubmit={addPending}>
            <input className={USER_INPUT} aria-label="Usernames" placeholder="@anna, @bob" value={draft} onChange={(event) => setDraft(event.target.value)} autoCapitalize="none" spellCheck={false} />
            <Button type="submit" variant="secondary" disabled={!draft.trim()}>
              Add
            </Button>
          </form>
          {pending.length > 0 ? (
            <>
              <ul className={CHIPS} aria-label="To share with">
                {pending.map((name) => (
                  <li key={name} className={CHIP}>
                    @{name}
                    <button type="button" className={CHIP_REMOVE} aria-label={`Remove @${name}`} onClick={() => setPending((current) => current.filter((entry) => entry !== name))}>
                      <PlusIcon className="size-4 rotate-45" />
                    </button>
                  </li>
                ))}
              </ul>
              <Button onClick={sendShares} loading={busy}>
                Share with {pending.length} {pending.length === 1 ? 'cook' : 'cooks'}
              </Button>
            </>
          ) : null}
          {shares.length > 0 ? (
            <ul className={SHARED_LIST} aria-label="Already shared with">
              {shares.map((user) => (
                <li key={user.id} className={SHARED_ROW}>
                  <span>
                    {user.profileName} <span className="text-ink-soft">@{user.username}</span>
                  </span>
                  <Button variant="ghost" small onClick={() => removeShare(user.username)} disabled={busy} aria-label={`Stop sharing with @${user.username}`}>
                    Stop
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        <section className={SECTION} aria-label="Share with a link">
          <h3 className={SECTION_TITLE}>With a link</h3>
          <p className={HINT}>Anyone who has the link can read this recipe, even without an account.</p>
          {link ? (
            <>
              <div className={LINK_BOX}>
                <input className={LINK_INPUT} readOnly value={link} aria-label="Share link" onFocus={(event) => event.currentTarget.select()} />
                <Button small onClick={copyLink}>
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>
              <div className={ROW_ACTIONS}>
                {canNativeShare ? (
                  <Button variant="secondary" small onClick={shareNative}>
                    Share with an app
                  </Button>
                ) : null}
                <Button variant="danger" small onClick={revokeLink} disabled={busy}>
                  Turn the link off
                </Button>
              </div>
              {copied ? (
                <p className={STATUS} role="status">
                  Link copied
                </p>
              ) : null}
            </>
          ) : (
            <Button variant="secondary" onClick={createLink} loading={busy}>
              Create a link
            </Button>
          )}
          {recipe.visibility === 'public' ? <p className={PUBLIC_NOTE}>This recipe is public: everybody can also find it in the search.</p> : null}
        </section>
      </div>
    </div>
  );
};
