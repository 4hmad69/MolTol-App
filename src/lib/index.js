export {
  ensureAnonymousSession,
  getActiveAuthenticatedSession,
  getCurrentAnonymousUserId,
  getFriendlyAuthErrorMessage,
  getSafeAuthRedirect,
  isAnonymousUser,
  isPermanentUser,
  isSessionExpired,
  signInWithEmail,
  signOutUser,
  signUpWithEmail,
  validateEmail,
  validateLoginInput,
  validatePassword,
  validateSignupInput,
} from './auth.js';
export {
  LOAD_PRICES_ERROR_MESSAGE,
  fetchAllAreasReports,
  fetchAreaReports,
  fetchAreas,
  fetchCategories,
  fetchHomePriceData,
  fetchItemPriceData,
  fetchProducts,
  getFriendlyLoadErrorMessage,
  mapDbReportToCalculationReport,
} from './priceQueries.js';
export {
  fetchShopsForArea,
  findOrCreateShop,
  getFriendlyReportErrorMessage,
  resolveAreaRecord,
  resolveProductRecord,
  submitPriceReport,
} from './priceReports.js';
export {
  getSupabaseConfigError,
  isSupabaseConfigured,
  requireSupabaseClient,
  supabase,
} from './supabase.js';
