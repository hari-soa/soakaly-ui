import { Link } from 'react-router';
import { Button, buttonClassName } from '../../components/ui/button';
import { useAuth } from '../../features/auth/auth_context';
import { ACTIONS, CARD, DETAILS, DETAIL_LABEL, DETAIL_ROW, DETAIL_VALUE, HAND, HEADER, PAGE, TEXT, TITLE } from './settings_page_styles';

export const SettingsPage = () => {
  const { status, user, signOut } = useAuth();

  if (status === 'loading') {
    return <p className={TEXT}>Loading your profile...</p>;
  }

  if (!user) {
    return (
      <div className={PAGE}>
        <div className={CARD}>
          <div className={HEADER}>
            <p className={HAND}>you are cooking as a guest</p>
            <h1 className={TITLE}>Keep your recipes everywhere</h1>
            <p className={TEXT}>Your recipes are saved on this device only. Sign in to keep them safe, follow other cooks and share your best dishes.</p>
          </div>
          <div className={ACTIONS}>
            <Link to="/sign-in" className={buttonClassName('primary')}>
              Sign in or create an account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={PAGE}>
      <div className={CARD}>
        <div className={HEADER}>
          <p className={HAND}>signed in</p>
          <h1 className={TITLE}>{user.profileName}</h1>
          <p className={TEXT}>@{user.username}</p>
        </div>
        <dl className={DETAILS}>
          <div className={DETAIL_ROW}>
            <dt className={DETAIL_LABEL}>First name</dt>
            <dd className={DETAIL_VALUE}>{user.firstName}</dd>
          </div>
          <div className={DETAIL_ROW}>
            <dt className={DETAIL_LABEL}>Last name</dt>
            <dd className={DETAIL_VALUE}>{user.lastName}</dd>
          </div>
        </dl>
        <div className={ACTIONS}>
          <Button variant="secondary" onClick={signOut}>
            Sign out
          </Button>
        </div>
      </div>
    </div>
  );
};
