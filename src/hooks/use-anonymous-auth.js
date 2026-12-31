import { useCallback, useEffect, useRef, useState } from 'react';

import { ensureAnonymousSession } from '@/lib/auth';
import { getSupabaseConfigError, supabase } from '@/lib/supabase';

export function useAnonymousAuth() {
  const isMountedRef = useRef(true);
  const [state, setState] = useState(() => {
    const configError = getSupabaseConfigError();
    return {
      session: null,
      user: null,
      userId: null,
      isAnonymous: false,
      loading: !configError,
      error: configError,
    };
  });

  const initialize = useCallback(async () => {
    if (!supabase) {
      if (isMountedRef.current) {
        setState({
          session: null,
          user: null,
          userId: null,
          isAnonymous: false,
          loading: false,
          error: getSupabaseConfigError(),
        });
      }
      return;
    }

    if (isMountedRef.current) {
      setState((prev) => ({
        ...prev,
        loading: true,
        error: null,
      }));
    }

    const result = await ensureAnonymousSession(supabase);

    if (!isMountedRef.current) {
      return;
    }

    setState({
      session: result.session,
      user: result.user,
      userId: result.userId,
      isAnonymous: Boolean(result.user?.is_anonymous),
      loading: false,
      error: result.errorMessage,
    });
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    initialize();

    if (!supabase) {
      return () => {
        isMountedRef.current = false;
      };
    }

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMountedRef.current) {
        return;
      }
      setState((prev) => ({
        ...prev,
        session: session || null,
        user: session?.user || null,
        userId: session?.user?.id || null,
        isAnonymous: Boolean(session?.user?.is_anonymous),
        loading: false,
      }));
    });

    return () => {
      isMountedRef.current = false;
      data?.subscription?.unsubscribe();
    };
  }, [initialize]);

  return {
    ...state,
    retry: initialize,
  };
}
