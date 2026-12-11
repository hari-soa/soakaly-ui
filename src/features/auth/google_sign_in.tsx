import { useEffect, useRef, useState } from 'react';
import { GOOGLE_CLIENT_ID } from '../../config/env';
import { GOOGLE_NOTE, GOOGLE_SLOT } from './google_sign_in_styles';
import { loadScript } from './script_loader';

const GOOGLE_SCRIPT = 'https://accounts.google.com/gsi/client';

interface GoogleIdentity {
  accounts: {
    id: {
      initialize: (options: { client_id: string; callback: (response: { credential: string }) => void }) => void;
      renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
    };
  };
}

export interface GoogleSignInProps {
  onToken: (idToken: string) => void;
  onFailure: () => void;
  clientId?: string;
}

export const GoogleSignIn = ({ onToken, onFailure, clientId = GOOGLE_CLIENT_ID }: GoogleSignInProps) => {
  const slot = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(true);

  useEffect(() => {
    if (!clientId) {
      return;
    }
    let cancelled = false;
    loadScript(GOOGLE_SCRIPT)
      .then(() => {
        const google = (window as unknown as { google?: GoogleIdentity }).google;
        if (cancelled || !google || !slot.current) {
          return;
        }
        google.accounts.id.initialize({ client_id: clientId, callback: ({ credential }) => onToken(credential) });
        google.accounts.id.renderButton(slot.current, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: 300 });
      })
      .catch(() => {
        if (!cancelled) {
          setReady(false);
          onFailure();
        }
      });
    return () => {
      cancelled = true;
    };
  }, [clientId, onToken, onFailure]);

  if (!clientId) {
    return <p className={GOOGLE_NOTE}>Google sign in is not configured yet.</p>;
  }
  if (!ready) {
    return <p className={GOOGLE_NOTE}>Google sign in could not be loaded.</p>;
  }
  return <div ref={slot} className={GOOGLE_SLOT} data-testid="google_button" />;
};
