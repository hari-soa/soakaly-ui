import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router';
import { describeError } from '../../api/api_error';
import type { PersonName } from '../../api/types';
import { AppleSignIn } from './apple_sign_in';
import { useAuth } from './auth_context';
import { GoogleSignIn } from './google_sign_in';
import { SOCIAL_ERROR, SOCIAL_STACK } from './social_sign_in_styles';

export interface SocialSignInProps {
  redirectTo?: string;
}

export const SocialSignIn = ({ redirectTo = '/' }: SocialSignInProps) => {
  const { signInWithGoogle, signInWithApple } = useAuth();
  const navigate = useNavigate();
  const [message, setMessage] = useState<string | null>(null);

  const finish = useCallback(
    (outcome: 'signed_in' | 'registration_required') => {
      navigate(outcome === 'signed_in' ? redirectTo : '/register', { replace: true });
    },
    [navigate, redirectTo],
  );

  const handleFailure = useCallback((error?: unknown) => {
    setMessage(error ? describeError(error) : 'Sign in did not complete. Please try again.');
  }, []);

  const handleGoogle = useCallback(
    (idToken: string) => {
      setMessage(null);
      signInWithGoogle(idToken).then(finish).catch(handleFailure);
    },
    [signInWithGoogle, finish, handleFailure],
  );

  const handleApple = useCallback(
    (idToken: string, name?: PersonName) => {
      setMessage(null);
      signInWithApple(idToken, name).then(finish).catch(handleFailure);
    },
    [signInWithApple, finish, handleFailure],
  );

  return (
    <div className={SOCIAL_STACK}>
      <GoogleSignIn onToken={handleGoogle} onFailure={handleFailure} />
      <AppleSignIn onToken={handleApple} onFailure={handleFailure} />
      {message ? (
        <p className={SOCIAL_ERROR} role="alert">
          {message}
        </p>
      ) : null}
    </div>
  );
};
