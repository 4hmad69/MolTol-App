export {
  ensureAnonymousSession,
  getCurrentAnonymousUserId,
  getFriendlyAuthErrorMessage,
  isSessionExpired,
} from './auth.js';
export {
  LOAD_PRICES_ERROR_MESSAGE,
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
