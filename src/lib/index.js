export {
  ensureAnonymousSession,
  getCurrentAnonymousUserId,
  getFriendlyAuthErrorMessage,
  isSessionExpired,
} from './auth.js';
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
