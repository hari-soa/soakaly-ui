import { useState } from 'react';
import { Link } from 'react-router';
import { Button, buttonClassName } from '../../components/ui/button';
import { useAuth } from '../../features/auth/auth_context';
import { usePendingCount } from '../../features/offline/offline_queue';
import { ProfileSettings } from '../../features/profiles/profile_settings';
import { ACTIONS, CARD, HAND, HEADER, PAGE, TEXT, TITLE, WARNING } from './settings_page_styles';

export const SettingsPage = () => {
  const { status, user, signOut } = useAuth();
  const pending = usePendingCount();
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);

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
      <div className={HEADER}>
        <p className={HAND}>signed in as @{user.username}</p>
        <h1 className={TITLE}>Settings</h1>
        <div className={ACTIONS}>
          <Link to={`/u/${user.username}`} className={buttonClassName('secondary', true)}>
            View my profile
          </Link>
          <Button variant="ghost" small onClick={pending > 0 ? () => setConfirmingSignOut(true) : signOut}>
            Sign out
          </Button>
        </div>
        {confirmingSignOut ? (
          <div className={WARNING} role="alert">
            <p>
              {pending === 1 ? '1 change is' : `${pending} changes are`} still waiting to be sent. Signing out now loses {pending === 1 ? 'it' : 'them'}.
            </p>
            <div className={ACTIONS}>
              <Button variant="danger" small onClick={signOut}>
                Sign out anyway
              </Button>
              <Button variant="ghost" small onClick={() => setConfirmingSignOut(false)}>
                Stay signed in
              </Button>
            </div>
          </div>
        ) : null}
      </div>
      <ProfileSettings key={user.id} user={user} />
    </div>
  );
};
