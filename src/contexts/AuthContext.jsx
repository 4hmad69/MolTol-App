import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  getFriendlyAuthErrorMessage,
  isAnonymousUser,
  isPermanentUser,
  isSessionExpired,
  signInWithEmail,
  signOutUser,
  signUpWithEmail,
} from '@/lib/auth';
import { getSupabaseConfigError, supabase } from '@/lib/supabase';

const AuthContext = createContext(null);

function buildStateFromSession(session, extra = {}) {
  const user = session?.user || null;
  const anonymous = isAnonymousUser(user);
  const authenticated = isPermanentUser(session);
  return {
    session: session || null,
    user,
    userId: authenticated ? user.id : null,
    isAnonymous: anonymous,
    isAuthenticated: authenticated,
    loading: false,
    authError: null,
    ...extra,
  };
}

export function AuthProvider({ children }) {
  const isMountedRef = useRef(true);
  const [state, setState] = useState(() => {
    const configError = getSupabaseConfigError();
    return {
      session: null,
      user: null,
      userId: null,
      isAnonymous: false,
      isAuthenticated: false,
      loading: !configError,
      authError: configError,
    };
  });

  const syncSession = useCallback(async () => {
    if (!supabase) {
      if (isMountedRef.current) {
        setState(
          buildStateFromSession(null, {
            authError: getSupabaseConfigError(),
          })
        );
      }
      return null;
    }

    try {
      const { data, error } = await supabase.auth.getSession();
      if (!isMountedRef.current) {
        return null;
      }

      if (error) {
        setState(
          buildStateFromSession(null, {
            authError: getFriendlyAuthErrorMessage(error, 'login'),
          })
        );
        return null;
      }

      const existingSession = data?.session || null;

      if (
        existingSession &&
        isPermanentUser(existingSession) &&
        isSessionExpired(existingSession)
      ) {
        const { data: refreshedData, error: refreshError } =
          await supabase.auth.refreshSession();
        if (!isMountedRef.current) {
          return null;
        }
        if (!refreshError && refreshedData?.session) {
          setState(buildStateFromSession(refreshedData.session));
          return refreshedData.session;
        }
        setState(
          buildStateFromSession(null, {
            authError: 'Your session has expired. Please log in again.',
          })
        );
        return null;
      }

      setState(buildStateFromSession(existingSession));
      return existingSession;
    } catch (error) {
      if (isMountedRef.current) {
        setState(
          buildStateFromSession(null, {
            authError: getFriendlyAuthErrorMessage(error, 'login'),
          })
        );
      }
      return null;
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    syncSession();

    if (!supabase) {
      return () => {
        isMountedRef.current = false;
      };
    }

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMountedRef.current) {
        return;
      }
      setState(buildStateFromSession(nextSession));
    });

    return () => {
      isMountedRef.current = false;
      data?.subscription?.unsubscribe();
    };
  }, [syncSession]);

  const signIn = useCallback(async ({ email, password }) => {
    const result = await signInWithEmail(supabase, { email, password });
    if (isMountedRef.current && result.ok && result.session) {
      setState(buildStateFromSession(result.session));
    }
    return result;
  }, []);

  const signUp = useCallback(async ({ email, password, confirmPassword }) => {
    const result = await signUpWithEmail(supabase, {
      email,
      password,
      confirmPassword,
    });
    if (isMountedRef.current && result.ok && result.session) {
      setState(buildStateFromSession(result.session));
    }
    return result;
  }, []);

  const signOut = useCallback(async () => {
    const result = await signOutUser(supabase);
    if (isMountedRef.current && result.ok) {
      setState(buildStateFromSession(null));
    }
    return result;
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      isConfigured: Boolean(supabase),
      signIn,
      signUp,
      signOut,
      refreshSession: syncSession,
    }),
    [state, signIn, signUp, signOut, syncSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
}
