import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  defaultArea,
  defaultProduct,
  findProduct,
  getAreaByName,
  getSingleParam,
} from '../src/data/index.js';
import {
  ensureAnonymousSession,
  getCurrentAnonymousUserId,
  isSessionExpired,
} from '../src/lib/auth.js';
import { fetchHomePriceData, fetchItemPriceData } from '../src/lib/priceQueries.js';
import { fetchShopsForArea } from '../src/lib/priceReports.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function readRepoFile(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

const layoutSource = readRepoFile('src/app/_layout.jsx');
const homeSource = readRepoFile('src/app/(tabs)/index.jsx');
const chooseAreaSource = readRepoFile('src/app/choose-area.jsx');
const itemPricesSource = readRepoFile('src/app/item-prices.jsx');
const reportPriceSource = readRepoFile('src/app/report-price.jsx');

for (const screenName of ['(tabs)', 'choose-area', 'item-prices', 'report-price']) {
  assert.ok(
    layoutSource.includes(`name="${screenName}"`),
    `Root layout must register ${screenName}`
  );
}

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
  'report-price.jsx',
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
assert.match(reportPriceSource, /router\.replace\(\{\s*pathname:\s*["']\/["'],\s*params:\s*\{\s*area:\s*result\.area\.name,\s*item:\s*result\.product\.name/);
assert.match(reportPriceSource, /hasSubmittedRef/);
assert.match(reportPriceSource, /isSubmittingRef/);

// Verify no demo fallbacks remain in any route screen.
for (const [label, source] of [
  ['home', homeSource],
  ['choose-area', chooseAreaSource],
  ['item-prices', itemPricesSource],
  ['report-price', reportPriceSource],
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

console.log('ALL_NAVIGATION_CHECKS_PASSED');
