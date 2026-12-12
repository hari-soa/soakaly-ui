import { Link, Navigate } from 'react-router';
import { useAuth } from '../../features/auth/auth_context';
import { SocialSignIn } from '../../features/auth/social_sign_in';
import { OnlineOnly } from '../../features/offline/online_only';
import { CARD, DIVIDER, GUEST_LINK, GUEST_NOTE, HAND, HEADER, PAGE, TEXT, TITLE } from './sign_in_page_styles';

export const SignInPage = () => {
  const { status } = useAuth();

  if (status === 'signed_in') {
    return <Navigate to="/" replace />;
  }

  return (
    <div className={PAGE}>
      <div className={CARD}>
        <div className={HEADER}>
          <p className={HAND}>welcome to your notebook</p>
          <h1 className={TITLE}>Sign in to keep your recipes safe</h1>
          <p className={TEXT}>With an account your recipes follow you on every device and you can share them with other cooks.</p>
        </div>
        <OnlineOnly what="Signing in">
          <SocialSignIn />
        </OnlineOnly>
        <p className={DIVIDER}>or</p>
        <p className={GUEST_NOTE}>
          <Link to="/" className={GUEST_LINK}>
            Continue without an account
          </Link>
          <br />
          Your recipes then stay on this device only.
        </p>
      </div>
    </div>
  );
};
