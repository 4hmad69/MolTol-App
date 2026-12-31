import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ALL_AREAS_NAME,
  areas as catalogAreas,
  createAllAreasSelection,
  defaultArea,
  defaultProduct,
  findProduct,
  getAreaByName,
  getSingleParam,
  isAllAreasSelection,
} from '../src/data/index.js';
import {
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
} from '../src/lib/auth.js';
import { fetchHomePriceData, fetchItemPriceData } from '../src/lib/priceQueries.js';
import { fetchShopsForArea, resolveAreaRecord, submitPriceReport } from '../src/lib/priceReports.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function readRepoFile(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

const layoutSource = readRepoFile('src/app/_layout.jsx');
const tabsSource = readRepoFile('src/components/app-tabs.jsx');
const webTabsSource = readRepoFile('src/components/app-tabs.web.tsx');
const homeSource = readRepoFile('src/app/(tabs)/index.jsx');
const compareSource = readRepoFile('src/app/(tabs)/compare.jsx');
const reportTabSource = readRepoFile('src/app/(tabs)/report.jsx');
const accountSource = readRepoFile('src/app/(tabs)/account.jsx');
const chooseAreaSource = readRepoFile('src/app/choose-area.jsx');
const itemPricesSource = readRepoFile('src/app/item-prices.jsx');
const reportPriceSource = readRepoFile('src/app/report-price.jsx');
const reportPriceViewSource = readRepoFile('src/components/ReportPriceView.jsx');
const loginSource = readRepoFile('src/app/login.jsx');
const signupSource = readRepoFile('src/app/signup.jsx');
const rlsMigrationSource = readRepoFile('supabase/migrations/002_email_auth_rls.sql');

for (const screenName of [
  '(tabs)',
  'choose-area',
  'item-prices',
  'report-price',
  'login',
  'signup',
]) {
  assert.ok(
    layoutSource.includes(`name="${screenName}"`),
    `Root layout must register ${screenName}`
  );
}
assert.ok(layoutSource.includes('AuthProvider'), 'Root layout must wrap app in AuthProvider');
assert.ok(layoutSource.includes('AreaProvider'), 'Root layout must wrap app in AreaProvider');
assert.ok(!layoutSource.includes('useAnonymousAuth'), 'Root layout must not start anonymous auth');

// Verify four primary tabs and unified web tabs export.
for (const tabName of ['index', 'compare', 'report', 'account']) {
  assert.ok(tabsSource.includes(`name="${tabName}"`), `Tabs must register ${tabName}`);
}
assert.ok(webTabsSource.includes('./app-tabs.jsx'), 'Web tabs must reuse native tab definition');

const tabsDir = path.join(repoRoot, 'src/app/(tabs)');
const tabRoutes = fs
  .readdirSync(tabsDir)
  .filter((name) => !name.startsWith('.'))
  .sort();
assert.deepEqual(tabRoutes, [
  '_layout.jsx',
  'account.jsx',
  'compare.jsx',
  'index.jsx',
  'report.jsx',
]);

// Verify Home compact header, Account screen logout, and shared ReportPriceView.
assert.ok(!homeSource.includes('logoutPill'), 'Home header must not duplicate prominent logout button');
assert.ok(homeSource.includes('openAccount'), 'Home header must navigate registered users to Account');
assert.ok(accountSource.includes('signOut'), 'Account screen must provide logout');
assert.ok(accountSource.includes('user?.email'), 'Account screen must display actual user email');
assert.ok(accountSource.includes('/login') && accountSource.includes('/signup'), 'Account screen must link to login and signup');
assert.ok(reportTabSource.includes('ReportPriceView'), 'Report tab must reuse ReportPriceView');
assert.ok(reportPriceSource.includes('ReportPriceView'), 'Report stack screen must reuse ReportPriceView');
assert.ok(compareSource.includes('/item-prices'), 'Compare tab must open existing Item Prices screen');
assert.ok(chooseAreaSource.includes('ALL_AREAS_NAME'), 'Choose Area must display All Areas option');
assert.equal(catalogAreas.length, 14, 'All 14 neighbourhoods must remain in catalog');
assert.ok(itemPricesSource.includes('shop.areaName'), 'Item Prices must display shop neighbourhood in All Areas mode');

const appDir = path.join(repoRoot, 'src/app');
const topLevelRoutes = fs
  .readdirSync(appDir)
  .filter((name) => !name.startsWith('.'))
  .sort();
assert.deepEqual(topLevelRoutes, [
  '(tabs)',
  '_layout.jsx',
  'choose-area.jsx',
  'item-prices.jsx',
  'login.jsx',
  'report-price.jsx',
  'signup.jsx',
]);

// Verify Home -> Choose Area, Home -> Item Prices, Home -> Report Price contracts.
assert.match(homeSource, /pathname:\s*["']\/choose-area["']/);
assert.match(homeSource, /params:\s*\{\s*area:\s*activeArea\s*\}/);
assert.match(homeSource, /pathname:\s*["']\/item-prices["']/);
assert.match(homeSource, /item:\s*itemName,\s*area:\s*activeArea/);
assert.match(homeSource, /pathname:\s*["']\/report-price["']/);

// Verify Choose Area -> Home contract.
assert.match(chooseAreaSource, /router\.replace\(\{\s*pathname:\s*['"]\/['"],\s*params:\s*\{\s*area:\s*selectedArea\s*\}/);

// Verify Item Prices -> Report Price contract.
assert.match(itemPricesSource, /pathname:\s*['"]\/report-price['"]/);
assert.match(itemPricesSource, /item:\s*productName,\s*area:\s*currentAreaName/);

// Verify Report Price -> Home context contract and duplicate-submit lock.
assert.match(reportPriceViewSource, /router\.replace\(\{\s*pathname:\s*["']\/["'],\s*params:\s*\{\s*area:\s*result\.area\.name,\s*item:\s*result\.product\.name/);
assert.match(reportPriceViewSource, /hasSubmittedRef/);
assert.match(reportPriceViewSource, /isSubmittingRef/);
assert.match(reportPriceViewSource, /requiresSpecificArea/);

// Verify no demo fallbacks remain in any route screen.
for (const [label, source] of [
  ['home', homeSource],
  ['compare', compareSource],
  ['report-tab', reportTabSource],
  ['account', accountSource],
  ['choose-area', chooseAreaSource],
  ['item-prices', itemPricesSource],
  ['report-price', reportPriceSource],
  ['report-price-view', reportPriceViewSource],
  ['login', loginSource],
  ['signup', signupSource],
]) {
  assert.ok(!source.includes('demoReports'), `${label} must not reference demoReports`);
  assert.ok(!source.includes('DEMO_DATA_NOTICE'), `${label} must not reference DEMO_DATA_NOTICE`);
  assert.ok(!source.includes('sb_secret_'), `${label} must not reference secret keys`);
  assert.ok(!source.includes('service_role'), `${label} must not reference service_role`);
}

// Verify navigation parameter normalization for missing/invalid/array inputs.
assert.equal(getSingleParam(undefined, 'Johar Town'), 'Johar Town');
assert.equal(getSingleParam(null, 'Johar Town'), 'Johar Town');
assert.equal(getSingleParam('', 'Johar Town'), '');
assert.equal(getSingleParam('Model Town', 'Johar Town'), 'Model Town');
assert.equal(getSingleParam(['Gulberg', 'Township'], 'Johar Town'), 'Gulberg');
assert.equal(getSingleParam([123, 'Township'], 'Johar Town'), 'Johar Town');
assert.equal(getSingleParam({}, 'Johar Town'), 'Johar Town');

assert.equal(findProduct(undefined), null);
assert.equal(findProduct(''), null);
assert.equal(findProduct('Unknown Item 123'), null);
assert.equal(findProduct('White Sugar (Cheeni)')?.name, 'White Sugar (Cheeni)');
assert.equal(findProduct('white-sugar-cheeni')?.name, 'White Sugar (Cheeni)');
assert.equal(getAreaByName(undefined), null);
assert.equal(getAreaByName('No Such Area'), null);
assert.equal(getAreaByName('Johar Town')?.name, 'Johar Town');
assert.equal(defaultArea.name, 'Johar Town');
assert.equal(defaultProduct.name, 'Atta Chakki (Wheat Flour)');

// Mocked invalid/missing navigation inputs against query helpers (zero live writes).
const mockDb = {
  areas: [
    { id: 'a-jt', slug: 'johar-town', name: 'Johar Town' },
    { id: 'a-mt', slug: 'model-town', name: 'Model Town' },
  ],
  categories: [
    { id: 'c-1', slug: 'sugar-gur-and-sweeteners', name: 'Sugar, Gur & Sweeteners', description: '', icon: 'spoon-sugar' },
  ],
  products: [
    { id: 'p-1', slug: 'white-sugar-cheeni', category_id: 'c-1', name: 'White Sugar (Cheeni)', unit: '1 kg', comparison_unit: 'kg' },
  ],
  shops: [
    { id: 's-1', area_id: 'a-jt', name: 'Al Madina Store', created_at: new Date().toISOString() },
  ],
  reports: [],
};

const mockClient = {
  from: (table) => {
    const filters = [];
    const apply = (rows) =>
      rows.filter((row) =>
        filters.every(([type, field, value]) => {
          if (type === 'eq') return row[field] === value;
          if (type === 'in') return value.includes(row[field]);
          return true;
        })
      );
    const getRows = () => {
      if (table === 'areas') return apply(mockDb.areas);
      if (table === 'categories') return apply(mockDb.categories);
      if (table === 'products') return apply(mockDb.products);
      if (table === 'shops') return apply(mockDb.shops);
      if (table === 'price_reports') return apply(mockDb.reports);
      return [];
    };
    const chain = {
      select: () => chain,
      eq: (field, value) => {
        filters.push(['eq', field, value]);
        return chain;
      },
      in: (field, value) => {
        filters.push(['in', field, value]);
        return chain;
      },
      order: async () => ({ data: getRows(), error: null }),
      maybeSingle: async () => ({ data: getRows()[0] || null, error: null }),
    };
    return chain;
  },
};

const homeMissingArea = await fetchHomePriceData(mockClient, { areaName: 'Invalid Area' });
assert.equal(homeMissingArea.ok, false);
assert.equal(homeMissingArea.area, null);

const homePunctArea = await fetchHomePriceData(mockClient, { areaName: '!!!' });
assert.equal(homePunctArea.ok, false);

const itemMissingProduct = await fetchItemPriceData(mockClient, {
  areaName: 'Johar Town',
  productIdentifier: 'does-not-exist',
});
assert.equal(itemMissingProduct.ok, false);
assert.equal(itemMissingProduct.product, null);

const itemEmptyParams = await fetchItemPriceData(mockClient, {
  areaName: '',
  productIdentifier: '',
});
assert.equal(itemEmptyParams.ok, false);

const shopsMissingArea = await fetchShopsForArea(mockClient, 'Unknown Place');
assert.ok(shopsMissingArea.error);
assert.deepEqual(shopsMissingArea.shops, []);

const shopsEmptyArea = await fetchShopsForArea(mockClient, 'Model Town');
assert.equal(shopsEmptyArea.error, null);
assert.deepEqual(shopsEmptyArea.shops, []);

// Verify anonymous auth helper behavior with mocks (no live user created).
assert.equal(isSessionExpired(null), true);
assert.equal(isSessionExpired({ user: { id: 'u1' }, expires_at: Math.floor(Date.now() / 1000) - 5 }), true);
assert.equal(isSessionExpired({ user: { id: 'u1' }, expires_at: Math.floor(Date.now() / 1000) + 600 }), false);

let signInCalls = 0;
let refreshCalls = 0;
const mockAuthClient = {
  auth: {
    getSession: async () => ({
      data: { session: { user: { id: 'anon-1', is_anonymous: true }, expires_at: Math.floor(Date.now() / 1000) + 600 } },
      error: null,
    }),
    refreshSession: async () => {
      refreshCalls += 1;
      return { data: { session: null }, error: null };
    },
    signInAnonymously: async () => {
      signInCalls += 1;
      return { data: null, error: new Error('Should not sign in') };
    },
  },
};
const reusedSession = await ensureAnonymousSession(mockAuthClient);
assert.equal(reusedSession.reused, true);
assert.equal(reusedSession.userId, 'anon-1');
assert.equal(signInCalls, 0);
assert.equal(refreshCalls, 0);
assert.equal(await getCurrentAnonymousUserId(mockAuthClient), 'anon-1');

const missingAuthClient = await ensureAnonymousSession(null);
assert.ok(missingAuthClient.error);
assert.equal(missingAuthClient.userId, null);

// Verify email/password auth helpers, validation, and safe redirects.
assert.equal(isAnonymousUser({ id: 'a1', is_anonymous: true }), true);
assert.equal(isAnonymousUser({ id: 'u1', email: 'a@b.com', is_anonymous: false }), false);
assert.equal(isPermanentUser({ user: { id: 'a1', is_anonymous: true } }), false);
assert.equal(isPermanentUser({ user: { id: 'u1', email: 'a@b.com', is_anonymous: false } }), true);
assert.equal(isPermanentUser(null), false);

assert.equal(validateEmail('').valid, false);
assert.equal(validateEmail('not-an-email').valid, false);
assert.equal(validateEmail(' User@Example.com ').email, 'user@example.com');
assert.equal(validatePassword('12345').valid, false);
assert.equal(validatePassword('123456').valid, true);
assert.equal(
  validateLoginInput({ email: 'user@example.com', password: '' }).field,
  'password'
);
assert.equal(
  validateSignupInput({
    email: 'user@example.com',
    password: 'password1',
    confirmPassword: 'password2',
  }).field,
  'confirmPassword'
);
assert.equal(
  validateSignupInput({
    email: 'user@example.com',
    password: 'password1',
    confirmPassword: 'password1',
  }).valid,
  true
);

assert.deepEqual(
  getSafeAuthRedirect({
    redirect: '/report-price',
    area: 'Johar Town',
    item: 'White Sugar (Cheeni)',
  }),
  {
    pathname: '/report-price',
    params: { area: 'Johar Town', item: 'White Sugar (Cheeni)' },
  }
);
assert.deepEqual(
  getSafeAuthRedirect({ redirect: 'https://evil.example', area: 'Gulberg' }),
  { pathname: '/', params: { area: 'Gulberg' } }
);

assert.match(
  getFriendlyAuthErrorMessage({ message: 'Invalid login credentials' }, 'login'),
  /incorrect email or password/i
);
assert.match(
  getFriendlyAuthErrorMessage({ message: 'Email not confirmed' }, 'login'),
  /confirm your email/i
);

const futureExp = Math.floor(Date.now() / 1000) + 3600;
const pastExp = Math.floor(Date.now() / 1000) - 60;

// Signup with email confirmation enabled returns no session.
const signupConfirmClient = {
  auth: {
    signUp: async () => ({
      data: { user: { id: 'new-1', email: 'new@example.com', identities: [{ id: 'i1' }] }, session: null },
      error: null,
    }),
  },
};
const confirmSignupRes = await signUpWithEmail(signupConfirmClient, {
  email: 'new@example.com',
  password: 'password123',
  confirmPassword: 'password123',
});
assert.equal(confirmSignupRes.ok, true);
assert.equal(confirmSignupRes.needsEmailConfirmation, true);
assert.equal(confirmSignupRes.alreadyRegistered, false);
assert.equal(confirmSignupRes.session, null);

// Signup obfuscated duplicate email (empty identities array).
const signupExistingClient = {
  auth: {
    signUp: async () => ({
      data: { user: { id: 'dup-1', email: 'dup@example.com', identities: [] }, session: null },
      error: null,
    }),
  },
};
const dupSignupRes = await signUpWithEmail(signupExistingClient, {
  email: 'dup@example.com',
  password: 'password123',
  confirmPassword: 'password123',
});
assert.equal(dupSignupRes.ok, true);
assert.equal(dupSignupRes.needsEmailConfirmation, true);
assert.equal(dupSignupRes.alreadyRegistered, true);

// Login success and invalid credentials.
const loginClient = {
  auth: {
    signInWithPassword: async ({ email, password }) => {
      if (password === 'correct123') {
        return {
          data: {
            session: { user: { id: 'reg-1', email, is_anonymous: false }, expires_at: futureExp },
            user: { id: 'reg-1', email, is_anonymous: false },
          },
          error: null,
        };
      }
      return { data: { session: null, user: null }, error: { message: 'Invalid login credentials' } };
    },
    signOut: async () => ({ error: null }),
  },
};
const badLogin = await signInWithEmail(loginClient, {
  email: 'reg@example.com',
  password: 'wrong',
});
assert.equal(badLogin.ok, false);
assert.match(badLogin.errorMessage, /incorrect email or password/i);

const goodLogin = await signInWithEmail(loginClient, {
  email: 'reg@example.com',
  password: 'correct123',
});
assert.equal(goodLogin.ok, true);
assert.equal(goodLogin.user.id, 'reg-1');

const logoutRes = await signOutUser(loginClient);
assert.equal(logoutRes.ok, true);

// Active session helper rejects missing, anonymous, and expired sessions.
const makeSessionClient = (session, refreshResult = { data: { session: null }, error: null }) => ({
  auth: {
    getSession: async () => ({ data: { session }, error: null }),
    refreshSession: async () => refreshResult,
    signInAnonymously: async () => {
      throw new Error('signInAnonymously must never be called for protected actions');
    },
  },
});

const noSessionActive = await getActiveAuthenticatedSession(makeSessionClient(null));
assert.equal(noSessionActive.isAuthenticated, false);
assert.equal(noSessionActive.isAnonymous, false);

const anonSessionActive = await getActiveAuthenticatedSession(
  makeSessionClient({ user: { id: 'anon-9', is_anonymous: true }, expires_at: futureExp })
);
assert.equal(anonSessionActive.isAuthenticated, false);
assert.equal(anonSessionActive.isAnonymous, true);

const expiredSessionActive = await getActiveAuthenticatedSession(
  makeSessionClient({ user: { id: 'reg-1', is_anonymous: false }, expires_at: pastExp })
);
assert.equal(expiredSessionActive.isAuthenticated, false);
assert.equal(expiredSessionActive.expired, true);

const refreshedSessionActive = await getActiveAuthenticatedSession(
  makeSessionClient(
    { user: { id: 'reg-1', is_anonymous: false }, expires_at: pastExp },
    {
      data: {
        session: { user: { id: 'reg-1', is_anonymous: false }, expires_at: futureExp },
      },
      error: null,
    }
  )
);
assert.equal(refreshedSessionActive.isAuthenticated, true);
assert.equal(refreshedSessionActive.userId, 'reg-1');

// Report submission rejects unauthenticated, anonymous, and expired sessions without DB writes.
let writeAttempts = 0;
const makeReportClient = (session, refreshResult) => ({
  auth: makeSessionClient(session, refreshResult).auth,
  from: (table) => {
    const filters = [];
    const apply = (rows) =>
      rows.filter((row) => filters.every(([field, value]) => row[field] === value));
    const getRows = () => {
      if (table === 'areas') return apply(mockDb.areas);
      if (table === 'products') return apply(mockDb.products);
      if (table === 'shops') return apply(mockDb.shops);
      return [];
    };
    const chain = {
      select: () => chain,
      eq: (field, value) => {
        filters.push([field, value]);
        return chain;
      },
      maybeSingle: async () => ({ data: getRows()[0] || null, error: null }),
      insert: (payload) => {
        writeAttempts += 1;
        return {
          select: () => ({
            single: async () => ({
              data: { id: `${table}-new-1`, created_at: new Date().toISOString(), ...payload },
              error: null,
            }),
          }),
        };
      },
    };
    return chain;
  },
});

const baseReportPayload = {
  areaName: 'Johar Town',
  product: findProduct('White Sugar (Cheeni)'),
  selectedShop: 'Other Shop',
  newShopName: 'New Corner Store',
  quantity: '1 kg',
  price: '175',
};

const unauthReport = await submitPriceReport(makeReportClient(null), baseReportPayload);
assert.equal(unauthReport.ok, false);
assert.equal(unauthReport.requiresAuth, true);

const anonReport = await submitPriceReport(
  makeReportClient({ user: { id: 'anon-9', is_anonymous: true }, expires_at: futureExp }),
  baseReportPayload
);
assert.equal(anonReport.ok, false);
assert.equal(anonReport.requiresAuth, true);
assert.equal(anonReport.isAnonymous, true);

const expiredReport = await submitPriceReport(
  makeReportClient({ user: { id: 'reg-1', is_anonymous: false }, expires_at: pastExp }),
  baseReportPayload
);
assert.equal(expiredReport.ok, false);
assert.equal(expiredReport.requiresAuth, true);
assert.equal(expiredReport.expired, true);
assert.equal(writeAttempts, 0);

// Registered non-anonymous user can create a shop and insert a price report.
const validReport = await submitPriceReport(
  makeReportClient({ user: { id: 'reg-1', email: 'reg@example.com', is_anonymous: false }, expires_at: futureExp }),
  baseReportPayload
);
assert.equal(validReport.ok, true);
assert.equal(validReport.userId, 'reg-1');
assert.equal(validReport.shopCreated, true);
assert.equal(validReport.shop.created_by, 'reg-1');
assert.equal(validReport.report.submitted_by, 'reg-1');
assert.equal(writeAttempts, 2);

// Verify RLS migration enforces non-anonymous inserts without destructive SQL.
assert.match(rlsMigrationSource, /Authenticated users can add shops/);
assert.match(rlsMigrationSource, /Authenticated users can insert own price reports/);
assert.match(rlsMigrationSource, /created_by = auth\.uid\(\)/);
assert.match(rlsMigrationSource, /submitted_by = auth\.uid\(\)/);
assert.equal(
  (rlsMigrationSource.match(/coalesce\(\(auth\.jwt\(\) ->> 'is_anonymous'\)::boolean, false\) = false/g) || []).length,
  2
);
assert.ok(!/drop\s+table|delete\s+from|truncate/i.test(rlsMigrationSource));

// Verify All Areas helpers and strict rejection for reporting/shop creation.
assert.equal(isAllAreasSelection('All Areas'), true);
assert.equal(isAllAreasSelection('all-areas'), true);
assert.equal(isAllAreasSelection('Johar Town'), false);
assert.equal(createAllAreasSelection().id, null);
assert.equal(createAllAreasSelection().isAllAreas, true);
assert.deepEqual(
  getSafeAuthRedirect({ redirect: '/report', area: 'Johar Town' }),
  { pathname: '/report', params: { area: 'Johar Town' } }
);
assert.deepEqual(
  getSafeAuthRedirect({ redirect: '/account', area: ALL_AREAS_NAME }),
  { pathname: '/account', params: { area: ALL_AREAS_NAME } }
);

const allAreasResolve = await resolveAreaRecord(mockClient, ALL_AREAS_NAME);
assert.ok(allAreasResolve.error);
assert.equal(allAreasResolve.data, null);

const allAreasWriteAttemptsBefore = writeAttempts;
const allAreasReport = await submitPriceReport(
  makeReportClient({ user: { id: 'reg-1', email: 'reg@example.com', is_anonymous: false }, expires_at: futureExp }),
  { ...baseReportPayload, areaName: ALL_AREAS_NAME }
);
assert.equal(allAreasReport.ok, false);
assert.equal(allAreasReport.requiresSpecificArea, true);
assert.equal(allAreasReport.field, 'area');
assert.equal(writeAttempts, allAreasWriteAttemptsBefore);

console.log('ALL_NAVIGATION_CHECKS_PASSED');
