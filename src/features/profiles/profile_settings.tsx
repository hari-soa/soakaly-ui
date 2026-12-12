import { useEffect, useId, useState } from 'react';
import type { FormEvent } from 'react';
import { describeError, isApiError } from '../../api/api_error';
import type { Me } from '../../api/types';
import { Avatar } from '../../components/profiles/avatar';
import { Button } from '../../components/ui/button';
import { Field } from '../../components/ui/field';
import { useDebouncedValue } from '../../hooks/use_debounced_value';
import { useOnlineStatus } from '../offline/online_status';
import { useAuth } from '../auth/auth_context';
import { describeUsernameProblem, isValidUsername, normalizeUsername } from '../auth/username_rules';
import { resizeImage } from '../recipes/image_tools';
import { defaultProfileApi } from './profile_api';
import type { ProfileApi } from './profile_api';
import {
  ACTIONS,
  AVATAR_ACTIONS,
  AVATAR_ROW,
  DANGER_SECTION,
  FILE_INPUT,
  FORM_ERROR,
  HINT,
  PRIVATE_NOTE,
  SECTION,
  OFFLINE_NOTICE,
  SECTION_TITLE,
  SUCCESS,
  TWO_COLUMNS,
} from './profile_settings_styles';

const AVATAR_MAX_SIDE = 512;

const AVAILABILITY_DELAY_MS = 400;

type Availability = 'idle' | 'checking' | 'available' | 'taken' | 'unknown';

export interface ProfileSettingsProps {
  user: Me;
  api?: ProfileApi;
}

export const ProfileSettings = ({ user, api = defaultProfileApi }: ProfileSettingsProps) => {
  const online = useOnlineStatus();
  const { updateUser, signOut, checkUsername } = useAuth();
  const avatarInputId = useId();
  const [username, setUsername] = useState(user.username);
  const [profileName, setProfileName] = useState(user.profileName);
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [birthDate, setBirthDate] = useState(user.birthDate ?? '');
  const [availability, setAvailability] = useState<Availability>('idle');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const normalized = normalizeUsername(username);
  const debounced = useDebouncedValue(normalized, AVAILABILITY_DELAY_MS);
  const changed = normalized !== user.username;
  const usernameProblem = changed ? describeUsernameProblem(normalized) : null;

  useEffect(() => {
    if (debounced === user.username || !isValidUsername(debounced)) {
      setAvailability('idle');
      return;
    }
    let cancelled = false;
    setAvailability('checking');
    checkUsername(debounced)
      .then((available) => !cancelled && setAvailability(available ? 'available' : 'taken'))
      .catch(() => !cancelled && setAvailability('unknown'));
    return () => {
      cancelled = true;
    };
  }, [debounced, user.username, checkUsername]);

  const usernameReady = !changed || (isValidUsername(normalized) && normalized === debounced && availability !== 'taken' && availability !== 'checking');
  const canSave = usernameReady && firstName.trim() !== '' && lastName.trim() !== '' && profileName.trim() !== '' && !saving;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSave) {
      return;
    }
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const updated = await api.updateMe({
        ...(changed ? { username: normalized } : {}),
        profileName: profileName.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        birthDate: birthDate || null,
      });
      updateUser(updated);
      setSaved(true);
    } catch (caught) {
      if (isApiError(caught) && caught.status === 409) {
        setAvailability('taken');
      } else {
        setError(describeError(caught));
      }
    } finally {
      setSaving(false);
    }
  };

  const changeAvatar = async (file: File | undefined) => {
    if (!file) {
      return;
    }
    setAvatarBusy(true);
    setError(null);
    try {
      updateUser(await api.setAvatar(await resizeImage(file, AVATAR_MAX_SIDE)));
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setAvatarBusy(false);
    }
  };

  const removeAvatar = async () => {
    setAvatarBusy(true);
    setError(null);
    try {
      updateUser(await api.removeAvatar());
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setAvatarBusy(false);
    }
  };

  const deleteAccount = async () => {
    setDeleting(true);
    setError(null);
    try {
      await api.deleteAccount();
      signOut();
    } catch (caught) {
      setError(describeError(caught));
      setDeleting(false);
    }
  };

  const usernameError = usernameProblem ?? (availability === 'taken' ? 'This username is already taken' : null);

  return (
    <fieldset disabled={!online} className="min-w-0 space-y-6">
      {online ? null : (
        <p role="status" className={OFFLINE_NOTICE}>
          Editing your profile needs an internet connection.
        </p>
      )}
      <section className={SECTION} aria-label="Profile photo">
        <h2 className={SECTION_TITLE}>Profile photo</h2>
        <div className={AVATAR_ROW}>
          <Avatar name={user.profileName} imageUrl={user.avatarUrl} size="large" />
          <div className={AVATAR_ACTIONS}>
            <label htmlFor={avatarInputId} className="inline-flex cursor-pointer items-center rounded-full border border-line bg-paper px-4 py-2 text-sm font-semibold hover:bg-paper-deep">
              {avatarBusy ? 'Saving...' : user.avatarUrl ? 'Change photo' : 'Add a photo'}
            </label>
            <input
              id={avatarInputId}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className={FILE_INPUT}
              disabled={avatarBusy}
              onChange={(event) => {
                void changeAvatar(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
            {user.avatarUrl ? (
              <Button variant="ghost" small onClick={removeAvatar} disabled={avatarBusy}>
                Remove photo
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      <form className={SECTION} onSubmit={handleSubmit} noValidate>
        <h2 className={SECTION_TITLE}>Public profile</h2>
        <Field label="Username" value={username} onChange={(event) => setUsername(event.target.value)} maxLength={20} autoCapitalize="none" spellCheck={false} error={usernameError} success={availability === 'available' && changed ? 'This username is free' : null} hint="Other cooks find you with it" />
        <Field label="Profile name" value={profileName} onChange={(event) => setProfileName(event.target.value)} maxLength={50} />
        <h2 className={SECTION_TITLE}>Private details</h2>
        <p className={PRIVATE_NOTE}>Only you can see your name and your birth date.</p>
        <div className={TWO_COLUMNS}>
          <Field label="First name" value={firstName} onChange={(event) => setFirstName(event.target.value)} maxLength={60} autoComplete="given-name" />
          <Field label="Last name" value={lastName} onChange={(event) => setLastName(event.target.value)} maxLength={60} autoComplete="family-name" />
        </div>
        <Field label="Birth date" optional type="date" value={birthDate} onChange={(event) => setBirthDate(event.target.value)} autoComplete="bday" />
        {error ? (
          <p className={FORM_ERROR} role="alert">
            {error}
          </p>
        ) : null}
        <div className={ACTIONS}>
          <Button type="submit" loading={saving} disabled={!canSave}>
            Save changes
          </Button>
          {saved ? (
            <span className={SUCCESS} role="status">
              Saved
            </span>
          ) : null}
        </div>
      </form>

      <section className={DANGER_SECTION} aria-label="Delete account">
        <h2 className={SECTION_TITLE}>Delete my account</h2>
        <p className={HINT}>This removes your profile, your recipes, your follows and your shares for good.</p>
        {confirmingDelete ? (
          <div className={ACTIONS} role="alertdialog" aria-label="Confirm account deletion">
            <Button variant="danger" onClick={deleteAccount} loading={deleting}>
              Yes, delete everything
            </Button>
            <Button variant="ghost" onClick={() => setConfirmingDelete(false)} disabled={deleting}>
              Keep my account
            </Button>
          </div>
        ) : (
          <Button variant="danger" onClick={() => setConfirmingDelete(true)}>
            Delete my account
          </Button>
        )}
      </section>
    </fieldset>
  );
};
