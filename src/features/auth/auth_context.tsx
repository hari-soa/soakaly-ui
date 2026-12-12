import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { clearToken, readToken, saveToken, subscribeToToken } from '../../api/session_token';
import type { Me, PersonName, RegisterInput } from '../../api/types';
import { isNetworkError } from '../offline/offline_error';
import { clearOfflineData, readCachedMe, writeCachedMe } from '../offline/offline_storage';
import { defaultAuthApi } from './auth_api';
import type { AuthApi } from './auth_api';

export type AuthStatus = 'loading' | 'guest' | 'signed_in';

export interface PendingRegistration {
  registrationToken: string;
  prefill: { firstName: string; lastName: string };
}

export type SignInOutcome = 'signed_in' | 'registration_required';

export interface AuthContextValue {
  status: AuthStatus;
  user: Me | null;
  pendingRegistration: PendingRegistration | null;
  signInWithGoogle: (idToken: string) => Promise<SignInOutcome>;
  signInWithApple: (idToken: string, name?: PersonName) => Promise<SignInOutcome>;
  register: (input: Omit<RegisterInput, 'registrationToken'>) => Promise<void>;
  updateUser: (user: Me) => void;
  signOut: () => void;
  checkUsername: (username: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export interface AuthProviderProps {
  children: ReactNode;
  api?: AuthApi;
}

export const AuthProvider = ({ children, api = defaultAuthApi }: AuthProviderProps) => {
  const [status, setStatus] = useState<AuthStatus>(() => (readToken() ? 'loading' : 'guest'));
  const [user, setUser] = useState<Me | null>(null);
  const [pendingRegistration, setPendingRegistration] = useState<PendingRegistration | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const refresh = () => setRefreshKey((key) => key + 1);
    window.addEventListener('online', refresh);
    return () => window.removeEventListener('online', refresh);
  }, []);

  useEffect(() => {
    if (!readToken()) {
      return;
    }
    let cancelled = false;
    api
      .fetchMe()
      .then((me) => {
        if (!cancelled) {
          writeCachedMe(me);
          setUser(me);
          setStatus('signed_in');
        }
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        const remembered = isNetworkError(error) ? readCachedMe() : null;
        if (remembered) {
          setUser(remembered);
          setStatus('signed_in');
        } else {
          setStatus('guest');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [api, refreshKey]);

  useEffect(
    () =>
      subscribeToToken(() => {
        if (!readToken()) {
          clearOfflineData();
          setUser(null);
          setStatus('guest');
        }
      }),
    [],
  );

  const openSession = useCallback((token: string, me: Me) => {
    saveToken(token);
    writeCachedMe(me);
    setUser(me);
    setStatus('signed_in');
    setPendingRegistration(null);
  }, []);

  const handleResult = useCallback(
    (result: Awaited<ReturnType<AuthApi['signInWithGoogle']>>): SignInOutcome => {
      if (result.status === 'authenticated') {
        openSession(result.token, result.user);
        return 'signed_in';
      }
      setPendingRegistration({ registrationToken: result.registrationToken, prefill: result.prefill });
      return 'registration_required';
    },
    [openSession],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      pendingRegistration,
      signInWithGoogle: async (idToken) => handleResult(await api.signInWithGoogle(idToken)),
      signInWithApple: async (idToken, name) => handleResult(await api.signInWithApple(idToken, name)),
      register: async (input) => {
        if (!pendingRegistration) {
          throw new Error('No registration in progress');
        }
        const session = await api.register({ ...input, registrationToken: pendingRegistration.registrationToken });
        openSession(session.token, session.user);
      },
      updateUser: (updated) => {
        writeCachedMe(updated);
        setUser(updated);
      },
      signOut: () => {
        setPendingRegistration(null);
        clearToken();
      },
      checkUsername: api.checkUsername,
    }),
    [status, user, pendingRegistration, api, handleResult, openSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
};
