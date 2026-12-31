const DEFAULT_EXPIRY_SKEW_SECONDS = 30;
const inFlightByClient = new WeakMap();

export function isSessionExpired(session, skewSeconds = DEFAULT_EXPIRY_SKEW_SECONDS) {
  if (!session || typeof session !== 'object') {
    return true;
  }
  if (!session.user || !session.user.id) {
    return true;
  }
  if (typeof session.expires_at !== 'number') {
    return false;
  }
  const nowSeconds = Math.floor(Date.now() / 1000);
  return session.expires_at <= nowSeconds + skewSeconds;
}

export function getFriendlyAuthErrorMessage(error) {
  const message = String(error?.message || error || '').toLowerCase();

  if (!message) {
    return 'Could not start an anonymous session. Please try again.';
  }
  if (message.includes('anonymous') && message.includes('disabled')) {
    return 'Anonymous sign-in is currently disabled. Please enable it in Supabase Auth settings.';
  }
  if (
    message.includes('network') ||
    message.includes('fetch') ||
    message.includes('failed to fetch') ||
    message.includes('timeout')
  ) {
    return 'Could not connect to verify your anonymous session. Check your internet and try again.';
  }
  if (message.includes('not configured') || message.includes('missing')) {
    return 'Supabase is not configured. Check your environment settings.';
  }
  return 'Could not start an anonymous session. Please try again.';
}

async function runEnsureAnonymousSession(client) {
  try {
    const { data: sessionData, error: sessionError } =
      await client.auth.getSession();

    if (sessionError) {
      return {
        session: null,
        user: null,
        userId: null,
        reused: false,
        error: sessionError,
        errorMessage: getFriendlyAuthErrorMessage(sessionError),
      };
    }

    const existingSession = sessionData?.session || null;

    if (existingSession && !isSessionExpired(existingSession)) {
      return {
        session: existingSession,
        user: existingSession.user,
        userId: existingSession.user.id,
        reused: true,
        error: null,
        errorMessage: null,
      };
    }

    if (existingSession && isSessionExpired(existingSession)) {
      const { data: refreshedData, error: refreshError } =
        await client.auth.refreshSession();

      if (!refreshError && refreshedData?.session?.user?.id) {
        return {
          session: refreshedData.session,
          user: refreshedData.session.user,
          userId: refreshedData.session.user.id,
          reused: true,
          error: null,
          errorMessage: null,
        };
      }
    }

    const { data: signInData, error: signInError } =
      await client.auth.signInAnonymously();

    if (signInError) {
      return {
        session: null,
        user: null,
        userId: null,
        reused: false,
        error: signInError,
        errorMessage: getFriendlyAuthErrorMessage(signInError),
      };
    }

    const newSession = signInData?.session || null;
    const newUser = signInData?.user || newSession?.user || null;

    if (!newSession || !newUser?.id) {
      const missingSessionError = new Error(
        'Anonymous sign-in did not return a valid session.'
      );
      return {
        session: null,
        user: null,
        userId: null,
        reused: false,
        error: missingSessionError,
        errorMessage: getFriendlyAuthErrorMessage(missingSessionError),
      };
    }

    return {
      session: newSession,
      user: newUser,
      userId: newUser.id,
      reused: false,
      error: null,
      errorMessage: null,
    };
  } catch (error) {
    return {
      session: null,
      user: null,
      userId: null,
      reused: false,
      error,
      errorMessage: getFriendlyAuthErrorMessage(error),
    };
  }
}

export async function ensureAnonymousSession(client) {
  if (!client || !client.auth) {
    const error = new Error('Supabase client is not configured.');
    return {
      session: null,
      user: null,
      userId: null,
      reused: false,
      error,
      errorMessage: getFriendlyAuthErrorMessage(error),
    };
  }

  const existingPromise = inFlightByClient.get(client);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = runEnsureAnonymousSession(client).finally(() => {
    inFlightByClient.delete(client);
  });

  inFlightByClient.set(client, promise);
  return promise;
}

export async function getCurrentAnonymousUserId(client) {
  const result = await ensureAnonymousSession(client);
  if (result.error || !result.userId) {
    throw new Error(
      result.errorMessage || 'Could not obtain an anonymous user ID.'
    );
  }
  return result.userId;
}
