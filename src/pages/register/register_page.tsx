import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { describeError, isApiError } from '../../api/api_error';
import { Button } from '../../components/ui/button';
import { Field } from '../../components/ui/field';
import { useAuth } from '../../features/auth/auth_context';
import { describeUsernameProblem, isValidUsername, normalizeUsername } from '../../features/auth/username_rules';
import { useDebouncedValue } from '../../hooks/use_debounced_value';
import { ACTIONS, CARD, FORM_ERROR, HAND, HEADER, PAGE, ROW, TEXT, TITLE } from './register_page_styles';

const AVAILABILITY_DELAY_MS = 400;

type Availability = 'idle' | 'checking' | 'available' | 'taken' | 'unknown';

export const RegisterPage = () => {
  const { status, pendingRegistration, register, checkUsername } = useAuth();
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState(pendingRegistration?.prefill.firstName ?? '');
  const [lastName, setLastName] = useState(pendingRegistration?.prefill.lastName ?? '');
  const [username, setUsername] = useState('');
  const [profileName, setProfileName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [availability, setAvailability] = useState<Availability>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const normalized = normalizeUsername(username);
  const debounced = useDebouncedValue(normalized, AVAILABILITY_DELAY_MS);
  const usernameProblem = normalized ? describeUsernameProblem(normalized) : null;

  useEffect(() => {
    if (!isValidUsername(debounced)) {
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
  }, [debounced, checkUsername]);

  if (status === 'signed_in') {
    return <Navigate to="/" replace />;
  }
  if (!pendingRegistration) {
    return <Navigate to="/sign-in" replace />;
  }

  const usernameReady = isValidUsername(normalized) && normalized === debounced && availability !== 'taken' && availability !== 'checking';
  const canSubmit = firstName.trim() && lastName.trim() && usernameReady && !submitting;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await register({
        username: normalized,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        ...(profileName.trim() ? { profileName: profileName.trim() } : {}),
        birthDate: birthDate || null,
      });
      navigate('/', { replace: true });
    } catch (error) {
      if (isApiError(error) && error.status === 409) {
        setAvailability('taken');
      } else if (isApiError(error) && error.status === 401) {
        navigate('/sign-in', { replace: true });
      } else {
        setFormError(describeError(error));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const usernameError = usernameProblem ?? (availability === 'taken' ? 'This username is already taken' : null);
  const usernameSuccess = availability === 'available' ? 'This username is free' : null;
  const usernameHint = availability === 'checking' ? 'Checking...' : 'Other cooks will find you with it';

  return (
    <div className={PAGE}>
      <form className={CARD} onSubmit={handleSubmit} noValidate>
        <div className={HEADER}>
          <p className={HAND}>one last step</p>
          <h1 className={TITLE}>Create your profile</h1>
          <p className={TEXT}>Your username and profile name are public. Your name and birth date stay private.</p>
        </div>
        <Field
          label="Username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={20}
          placeholder="marie_cuisine"
          error={usernameError}
          success={usernameSuccess}
          hint={usernameHint}
          required
        />
        <Field label="Profile name" optional value={profileName} onChange={(event) => setProfileName(event.target.value)} maxLength={50} placeholder="Marie in the kitchen" />
        <div className={ROW}>
          <Field label="First name" value={firstName} onChange={(event) => setFirstName(event.target.value)} autoComplete="given-name" maxLength={60} required />
          <Field label="Last name" value={lastName} onChange={(event) => setLastName(event.target.value)} autoComplete="family-name" maxLength={60} required />
        </div>
        <Field label="Birth date" optional type="date" value={birthDate} onChange={(event) => setBirthDate(event.target.value)} autoComplete="bday" />
        {formError ? (
          <p className={FORM_ERROR} role="alert">
            {formError}
          </p>
        ) : null}
        <div className={ACTIONS}>
          <Button type="submit" loading={submitting} disabled={!canSubmit}>
            Start my notebook
          </Button>
          <Link to="/sign-in" className="text-center text-sm text-ink-soft hover:underline">
            Use another account
          </Link>
        </div>
      </form>
    </div>
  );
};
