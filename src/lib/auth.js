const DEFAULT_EXPIRY_SKEW_SECONDS = 30;
const MIN_PASSWORD_LENGTH = 6;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_AUTH_REDIRECTS = new Set([
  '/',
  '/compare',
  '/report',
  '/account',
  '/choose-area',
  '/item-prices',
  '/report-price',
]);
const inFlightByClient = new WeakMap();

export function isAnonymousUser(user) {
  return Boolean(user && user.is_anonymous === true);
}

export function isPermanentUser(session) {
  return Boolean(
    session &&
      typeof session === 'object' &&
      session.user &&
      session.user.id &&
      !isAnonymousUser(session.user)
  );
}

export function validateEmail(input) {
  const email = String(input ?? '').trim().toLowerCase();
  if (!email) {
    return { valid: false, email: '', error: 'Please enter your email address.' };
  }
  if (!EMAIL_PATTERN.test(email)) {
    return { valid: false, email, error: 'Please enter a valid email address.' };
  }
  return { valid: true, email, error: null };
}

export function validatePassword(input, { minLength = MIN_PASSWORD_LENGTH } = {}) {
  const password = String(input ?? '');
  if (!password) {
    return { valid: false, error: 'Please enter your password.' };
  }
  if (minLength > 0 && password.length < minLength) {
    return {
      valid: false,
      error: `Password must be at least ${minLength} characters long.`,
    };
  }
  return { valid: true, error: null };
}

export function validateLoginInput({ email, password }) {
  const emailResult = validateEmail(email);
  if (!emailResult.valid) {
    return {
      valid: false,
      email: emailResult.email,
      field: 'email',
      error: emailResult.error,
    };
  }

  const passwordResult = validatePassword(password, { minLength: 0 });
  if (!passwordResult.valid) {
    return {
      valid: false,
      email: emailResult.email,
      field: 'password',
      error: passwordResult.error,
    };
  }

  return {
    valid: true,
    email: emailResult.email,
    field: null,
    error: null,
  };
}

export function validateSignupInput({ email, password, confirmPassword }) {
  const emailResult = validateEmail(email);
  if (!emailResult.valid) {
    return {
      valid: false,
      email: emailResult.email,
      field: 'email',
      error: emailResult.error,
    };
  }

  const passwordResult = validatePassword(password, {
    minLength: MIN_PASSWORD_LENGTH,
  });
  if (!passwordResult.valid) {
    return {
      valid: false,
      email: emailResult.email,
      field: 'password',
      error: passwordResult.error,
    };
  }

  const confirmation = String(confirmPassword ?? '');
  if (!confirmation) {
    return {
      valid: false,
      email: emailResult.email,
      field: 'confirmPassword',
      error: 'Please confirm your password.',
    };
  }

  if (password !== confirmation) {
    return {
      valid: false,
      email: emailResult.email,
      field: 'confirmPassword',
      error: 'Passwords do not match.',
    };
  }

  return {
    valid: true,
    email: emailResult.email,
    field: null,
    error: null,
  };
}

export function getSafeAuthRedirect({ redirect, area, item } = {}) {
  const pathname = ALLOWED_AUTH_REDIRECTS.has(redirect) ? redirect : '/';
  const params = {};
  if (typeof area === 'string' && area.trim()) {
    params.area = area.trim();
  }
  if (typeof item === 'string' && item.trim()) {
    params.item = item.trim();
  }
  return Object.keys(params).length > 0 ? { pathname, params } : { pathname };
}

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

export function getFriendlyAuthErrorMessage(error, context = 'anonymous') {
  const code = String(error?.code || '').toLowerCase();
  const status = Number(error?.status || 0);
  const message = String(error?.message || error || '').toLowerCase();

  if (
    message.includes('network') ||
    message.includes('fetch') ||
    message.includes('failed to fetch') ||
    message.includes('timeout')
  ) {
    return context === 'anonymous'
      ? 'Could not connect to verify your anonymous session. Check your internet and try again.'
      : 'Could not connect. Check your internet connection and try again.';
  }

  if (message.includes('not configured') || message.includes('missing expo_public')) {
    return 'Supabase is not configured. Check your environment settings.';
  }

  if (
    status === 429 ||
    code.includes('rate_limit') ||
    message.includes('rate limit') ||
    message.includes('too many requests')
  ) {
    return 'Too many attempts. Please wait a minute and try again.';
  }

  if (context === 'login' || context === 'signup' || context === 'logout') {
    if (
      code === 'invalid_credentials' ||
      message.includes('invalid login credentials')
    ) {
      return 'Incorrect email or password. Please try again.';
    }
    if (
      code === 'email_not_confirmed' ||
      message.includes('email not confirmed')
    ) {
      return 'Please confirm your email address before logging in. Check your inbox and spam folder.';
    }
    if (
      code === 'user_already_exists' ||
      code === 'email_exists' ||
      message.includes('user already registered') ||
      message.includes('already exists')
    ) {
      return 'An account with this email already exists. Try logging in instead.';
    }
    if (
      code === 'weak_password' ||
      (message.includes('password') &&
        (message.includes('at least') ||
          message.includes('weak') ||
          message.includes('characters')))
    ) {
      return `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`;
    }
    if (
      code === 'validation_failed' ||
      message.includes('invalid email') ||
      message.includes('unable to validate email')
    ) {
      return 'Please enter a valid email address.';
    }
    if (
      code === 'signup_disabled' ||
      message.includes('signups not allowed')
    ) {
      return 'New account signups are currently disabled.';
    }
    if (context === 'login') {
      return 'Could not log in right now. Please try again.';
    }
    if (context === 'signup') {
      return 'Could not create your account right now. Please try again.';
    }
    return 'Could not log out right now. Please try again.';
  }

  if (!message) {
    return 'Could not start an anonymous session. Please try again.';
  }
  if (message.includes('anonymous') && message.includes('disabled')) {
    return 'Anonymous sign-in is currently disabled. Please enable it in Supabase Auth settings.';
  }
  if (message.includes('missing')) {
    return 'Supabase is not configured. Check your environment settings.';
  }
  return 'Could not start an anonymous session. Please try again.';
}

export async function getActiveAuthenticatedSession(client) {
  if (!client || !client.auth) {
    const error = new Error('Supabase client is not configured.');
    return {
      session: null,
      user: null,
      userId: null,
      isAnonymous: false,
      isAuthenticated: false,
      expired: false,
      error,
      errorMessage: 'Supabase is not configured. Check your environment settings.',
    };
  }

  try {
    const { data: sessionData, error: sessionError } =
      await client.auth.getSession();

    if (sessionError) {
      return {
        session: null,
        user: null,
        userId: null,
        isAnonymous: false,
        isAuthenticated: false,
        expired: false,
        error: sessionError,
        errorMessage: getFriendlyAuthErrorMessage(sessionError, 'login'),
      };
    }

    const existingSession = sessionData?.session || null;

    if (!existingSession || !existingSession.user?.id) {
      return {
        session: null,
        user: null,
        userId: null,
        isAnonymous: false,
        isAuthenticated: false,
        expired: false,
        error: new Error('Authentication required.'),
        errorMessage: 'Please log in with your email account to submit a price report.',
      };
    }

    if (isAnonymousUser(existingSession.user)) {
      return {
        session: existingSession,
        user: existingSession.user,
        userId: null,
        isAnonymous: true,
        isAuthenticated: false,
        expired: false,
        error: new Error('Anonymous session cannot submit reports.'),
        errorMessage:
          'Guest sessions cannot submit price reports. Please log in or create an account.',
      };
    }

    if (!isSessionExpired(existingSession)) {
      return {
        session: existingSession,
        user: existingSession.user,
        userId: existingSession.user.id,
        isAnonymous: false,
        isAuthenticated: true,
        expired: false,
        error: null,
        errorMessage: null,
      };
    }

    const { data: refreshedData, error: refreshError } =
      await client.auth.refreshSession();
    const refreshedSession = refreshedData?.session || null;

    if (
      !refreshError &&
      refreshedSession &&
      isPermanentUser(refreshedSession) &&
      !isSessionExpired(refreshedSession)
    ) {
      return {
        session: refreshedSession,
        user: refreshedSession.user,
        userId: refreshedSession.user.id,
        isAnonymous: false,
        isAuthenticated: true,
        expired: false,
        error: null,
        errorMessage: null,
      };
    }

    return {
      session: null,
      user: null,
      userId: null,
      isAnonymous: false,
      isAuthenticated: false,
      expired: true,
      error: refreshError || new Error('Session expired.'),
      errorMessage: 'Your session has expired. Please log in again to submit a report.',
    };
  } catch (error) {
    return {
      session: null,
      user: null,
      userId: null,
      isAnonymous: false,
      isAuthenticated: false,
      expired: false,
      error,
      errorMessage: getFriendlyAuthErrorMessage(error, 'login'),
    };
  }
}

export async function signInWithEmail(client, { email, password }) {
  const validation = validateLoginInput({ email, password });
  if (!validation.valid) {
    return {
      ok: false,
      session: null,
      user: null,
      field: validation.field,
      error: new Error(validation.error),
      errorMessage: validation.error,
    };
  }

  if (!client || !client.auth) {
    const error = new Error('Supabase client is not configured.');
    return {
      ok: false,
      session: null,
      user: null,
      field: null,
      error,
      errorMessage: 'Supabase is not configured. Check your environment settings.',
    };
  }

  try {
    const { data, error } = await client.auth.signInWithPassword({
      email: validation.email,
      password: String(password),
    });

    if (error) {
      return {
        ok: false,
        session: null,
        user: null,
        field: null,
        error,
        errorMessage: getFriendlyAuthErrorMessage(error, 'login'),
      };
    }

    const session = data?.session || null;
    const user = data?.user || session?.user || null;

    if (!session || !user?.id || isAnonymousUser(user)) {
      const invalidError = new Error('Login did not return a registered user session.');
      return {
        ok: false,
        session: null,
        user: null,
        field: null,
        error: invalidError,
        errorMessage: 'Could not verify your account session. Please try again.',
      };
    }

    return {
      ok: true,
      session,
      user,
      field: null,
      error: null,
      errorMessage: null,
    };
  } catch (error) {
    return {
      ok: false,
      session: null,
      user: null,
      field: null,
      error,
      errorMessage: getFriendlyAuthErrorMessage(error, 'login'),
    };
  }
}

export async function signUpWithEmail(client, { email, password, confirmPassword }) {
  const validation = validateSignupInput({ email, password, confirmPassword });
  if (!validation.valid) {
    return {
      ok: false,
      needsEmailConfirmation: false,
      alreadyRegistered: false,
      session: null,
      user: null,
      field: validation.field,
      error: new Error(validation.error),
      errorMessage: validation.error,
    };
  }

  if (!client || !client.auth) {
    const error = new Error('Supabase client is not configured.');
    return {
      ok: false,
      needsEmailConfirmation: false,
      alreadyRegistered: false,
      session: null,
      user: null,
      field: null,
      error,
      errorMessage: 'Supabase is not configured. Check your environment settings.',
    };
  }

  try {
    const { data, error } = await client.auth.signUp({
      email: validation.email,
      password: String(password),
    });

    if (error) {
      return {
        ok: false,
        needsEmailConfirmation: false,
        alreadyRegistered: false,
        session: null,
        user: null,
        field: null,
        error,
        errorMessage: getFriendlyAuthErrorMessage(error, 'signup'),
      };
    }

    const session = data?.session || null;
    const user = data?.user || session?.user || null;

    if (session && isPermanentUser(session)) {
      return {
        ok: true,
        needsEmailConfirmation: false,
        alreadyRegistered: false,
        session,
        user,
        field: null,
        error: null,
        errorMessage: null,
      };
    }

    // Supabase returns an empty identities array when email confirmation is on
    // and the email is already registered (to avoid leaking account existence).
    const alreadyRegistered = Boolean(
      user && Array.isArray(user.identities) && user.identities.length === 0
    );

    if (alreadyRegistered) {
      return {
        ok: true,
        needsEmailConfirmation: true,
        alreadyRegistered: true,
        session: null,
        user,
        field: null,
        error: null,
        errorMessage: null,
      };
    }

    if (!user?.id) {
      const missingUserError = new Error('Signup did not return an account record.');
      return {
        ok: false,
        needsEmailConfirmation: false,
        alreadyRegistered: false,
        session: null,
        user: null,
        field: null,
        error: missingUserError,
        errorMessage: getFriendlyAuthErrorMessage(missingUserError, 'signup'),
      };
    }

    return {
      ok: true,
      needsEmailConfirmation: true,
      alreadyRegistered: false,
      session: null,
      user,
      field: null,
      error: null,
      errorMessage: null,
    };
  } catch (error) {
    return {
      ok: false,
      needsEmailConfirmation: false,
      alreadyRegistered: false,
      session: null,
      user: null,
      field: null,
      error,
      errorMessage: getFriendlyAuthErrorMessage(error, 'signup'),
    };
  }
}

export async function signOutUser(client) {
  if (!client || !client.auth) {
    const error = new Error('Supabase client is not configured.');
    return {
      ok: false,
      error,
      errorMessage: 'Supabase is not configured. Check your environment settings.',
    };
  }

  try {
    const { error } = await client.auth.signOut();
    if (error) {
      return {
        ok: false,
        error,
        errorMessage: getFriendlyAuthErrorMessage(error, 'logout'),
      };
    }
    return {
      ok: true,
      error: null,
      errorMessage: null,
    };
  } catch (error) {
    return {
      ok: false,
      error,
      errorMessage: getFriendlyAuthErrorMessage(error, 'logout'),
    };
  }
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
