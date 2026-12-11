import { useState } from 'react';
import { APPLE_CLIENT_ID, APPLE_REDIRECT_URI } from '../../config/env';
import type { PersonName } from '../../api/types';
import { APPLE_BUTTON, APPLE_NOTE } from './apple_sign_in_styles';
import { loadScript } from './script_loader';

const APPLE_SCRIPT = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js';

interface AppleAuthorization {
  authorization: { id_token: string };
  user?: { name?: { firstName?: string; lastName?: string } };
}

interface AppleId {
  auth: {
    init: (options: Record<string, unknown>) => void;
    signIn: () => Promise<AppleAuthorization>;
  };
}

export interface AppleSignInProps {
  onToken: (idToken: string, name?: PersonName) => void;
  onFailure: () => void;
  clientId?: string;
  redirectUri?: string;
}

export const AppleSignIn = ({ onToken, onFailure, clientId = APPLE_CLIENT_ID, redirectUri = APPLE_REDIRECT_URI }: AppleSignInProps) => {
  const [busy, setBusy] = useState(false);

  if (!clientId || !redirectUri) {
    return <p className={APPLE_NOTE}>Apple sign in is not configured yet.</p>;
  }

  const handleClick = async () => {
    setBusy(true);
    try {
      await loadScript(APPLE_SCRIPT);
      const apple = (window as unknown as { AppleID?: AppleId }).AppleID;
      if (!apple) {
        throw new Error('Apple script missing');
      }
      apple.auth.init({ clientId, scope: 'name email', redirectURI: redirectUri, usePopup: true });
      const result = await apple.auth.signIn();
      onToken(result.authorization.id_token, result.user?.name);
    } catch {
      onFailure();
    } finally {
      setBusy(false);
    }
  };

  return (
    <button type="button" className={APPLE_BUTTON} onClick={handleClick} disabled={busy}>
      Continue with Apple
    </button>
  );
};
