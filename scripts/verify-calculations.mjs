import assert from 'node:assert/strict';

import { buildDemoReports, getAreaByName, getProductByName } from '../src/data/index.js';
import {
  LOAD_PRICES_ERROR_MESSAGE,
  fetchAreaReports,
  fetchAreas,
  fetchCategories,
  fetchHomePriceData,
  fetchItemPriceData,
  fetchProducts,
  getFriendlyLoadErrorMessage,
  mapDbReportToCalculationReport,
} from '../src/lib/priceQueries.js';
import {
  fetchShopsForArea,
  findOrCreateShop,
  getFriendlyReportErrorMessage,
  resolveAreaRecord,
  resolveProductRecord,
  submitPriceReport,
} from '../src/lib/priceReports.js';
import {
  calculateMedian,
  calculateUsualPrice,
  calculateWeightedMedian,
  compareShopsForProduct,
  excludeExtremePrices,
  formatCurrency,
  getRecencyWeight,
  isShopAboveUsualPrice,
  normalizePrice,
  parseQuantity,
  summarizeProductPrices,
  validatePriceReportInput,
} from '../src/utils/index.js';

const fixedNow = new Date('2026-12-30T12:00:00Z');
const daysAgo = (days) =>
  new Date(fixedNow.getTime() - days * 24 * 60 * 60 * 1000).toISOString();

assert.equal(normalizePrice('1600', '10 kg', '10 kg').normalizedPrice, 160);
assert.equal(normalizePrice('88', '500 g', '1 kg').normalizedPrice, 176);
assert.equal(normalizePrice('265', '500 ml', '1 litre').normalizedPrice, 530);
assert.equal(normalizePrice('150', '1.5 litre', '1.5 litre').normalizedPrice, 100);
assert.equal(normalizePrice('340', 'dozen', 'dozen').normalizedPrice, 340);
assert.equal(normalizePrice('140', '2 packs', 'pack').normalizedPrice, 70);
assert.equal(normalizePrice('220', '2 bars', 'bar').normalizedPrice, 110);
assert.equal(normalizePrice('1,550', '10 kg', '10 kg').normalizedPrice, 155);
assert.equal(normalizePrice('200', '1 kg', '1 litre').ok, false);
assert.equal(parseQuantity('0 kg'), null);
assert.equal(parseQuantity('-1 kg'), null);
assert.equal(parseQuantity('1.2.3 kg'), null);
assert.equal(formatCurrency(1600), 'Rs. 1,600');
assert.equal(formatCurrency(160.5), 'Rs. 160.5');

assert.equal(
  validatePriceReportInput({
    product: getProductByName('White Sugar (Cheeni)'),
    area: 'Johar Town',
    selectedShop: 'Other Shop',
    newShopName: '   ',
    quantity: '1 kg',
    price: '175',
  }).valid,
  false
);
assert.equal(
  validatePriceReportInput({
    product: getProductByName('White Sugar (Cheeni)'),
    area: 'Johar Town',
    selectedShop: 'Other Shop',
    newShopName: 'Bismillah Mart',
    quantity: '500 g',
    price: '90',
  }).normalized.normalizedPrice,
  180
);

assert.equal(calculateMedian([]), null);
assert.equal(calculateMedian([42]), 42);
assert.equal(calculateMedian([10, 30, 20]), 20);
assert.equal(calculateMedian([10, 20, 30, 40]), 25);

assert.equal(getRecencyWeight(daysAgo(0), fixedNow), 3);
assert.equal(getRecencyWeight(daysAgo(7), fixedNow), 3);
assert.equal(getRecencyWeight(daysAgo(8), fixedNow), 2);
assert.equal(getRecencyWeight(daysAgo(14), fixedNow), 2);
assert.equal(getRecencyWeight(daysAgo(15), fixedNow), 1);
assert.equal(getRecencyWeight(daysAgo(30), fixedNow), 1);
assert.equal(getRecencyWeight(daysAgo(31), fixedNow), 0.5);
assert.equal(getRecencyWeight('invalid-date', fixedNow), 0);

assert.equal(
  calculateWeightedMedian([
    { value: 100, weight: 2 },
    { value: 200, weight: 2 },
  ]),
  150
);
assert.equal(
  calculateWeightedMedian([
    { value: 100, weight: 1 },
    { value: 200, weight: 3 },
  ]),
  200
);

assert.equal(normalizePrice('45', '0.25 kg', '1 kg').normalizedPrice, 180);
assert.equal(normalizePrice('115', '0.5 liter', '1 litre').normalizedPrice, 230);
assert.equal(normalizePrice('225', '1.25 kgs', '1 kg').normalizedPrice, 180);
assert.equal(normalizePrice('130', '250 ml', '1 litre').normalizedPrice, 520);
assert.equal(normalizePrice('135', '750 gm', '1 kg').normalizedPrice, 180);
assert.equal(normalizePrice('160', '1 kilogram', '1 kg').normalizedPrice, 160);
assert.equal(normalizePrice('230', '1 ltr', '1 litre').normalizedPrice, 230);
assert.equal(normalizePrice('680', '2 dozens', 'dozen').normalizedPrice, 340);
assert.equal(normalizePrice('200', '2 bars', 'bar').normalizedPrice, 100);

const typoDataset = [
  { id: '1', areaId: 'a', productId: 'p', normalizedPrice: 155, createdAt: daysAgo(1) },
  { id: '2', areaId: 'a', productId: 'p', normalizedPrice: 160, createdAt: daysAgo(2) },
  { id: '3', areaId: 'a', productId: 'p', normalizedPrice: 162, createdAt: daysAgo(3) },
  { id: '4', areaId: 'a', productId: 'p', normalizedPrice: 165, createdAt: daysAgo(4) },
  { id: '5', areaId: 'a', productId: 'p', normalizedPrice: 1600, createdAt: daysAgo(1) },
];
const outlierCheck = excludeExtremePrices(typoDataset);
assert.equal(outlierCheck.excluded.length, 1);
assert.equal(outlierCheck.excluded[0].id, '5');

const zeroIqrDataset = [
  { id: '1', areaId: 'a', productId: 'p', normalizedPrice: 160, createdAt: daysAgo(1) },
  { id: '2', areaId: 'a', productId: 'p', normalizedPrice: 160, createdAt: daysAgo(2) },
  { id: '3', areaId: 'a', productId: 'p', normalizedPrice: 160, createdAt: daysAgo(3) },
  { id: '4', areaId: 'a', productId: 'p', normalizedPrice: 160, createdAt: daysAgo(4) },
  { id: '5', areaId: 'a', productId: 'p', normalizedPrice: 16, createdAt: daysAgo(1) },
];
assert.equal(excludeExtremePrices(zeroIqrDataset).excluded.length, 1);
assert.equal(excludeExtremePrices(zeroIqrDataset).method, 'median-ratio');

const threeWithTypo = [
  { id: '1', areaId: 'a', productId: 'p', normalizedPrice: 160, createdAt: daysAgo(1) },
  { id: '2', areaId: 'a', productId: 'p', normalizedPrice: 165, createdAt: daysAgo(2) },
  { id: '3', areaId: 'a', productId: 'p', normalizedPrice: 1600, createdAt: daysAgo(1) },
];
const threeWithTypoSummary = calculateUsualPrice(threeWithTypo, { now: fixedNow });
assert.equal(threeWithTypoSummary.excludedOutlierCount, 1);
assert.equal(threeWithTypoSummary.hasEnoughReports, false);

const recencyReports = [
  { id: '1', areaId: 'a', productId: 'p', normalizedPrice: 100, createdAt: daysAgo(45) },
  { id: '2', areaId: 'a', productId: 'p', normalizedPrice: 105, createdAt: daysAgo(40) },
  { id: '3', areaId: 'a', productId: 'p', normalizedPrice: 110, createdAt: daysAgo(35) },
  { id: '4', areaId: 'a', productId: 'p', normalizedPrice: 150, createdAt: daysAgo(1) },
  { id: '5', areaId: 'a', productId: 'p', normalizedPrice: 155, createdAt: daysAgo(2) },
];
const recencySummary = calculateUsualPrice(recencyReports, { now: fixedNow });
assert.equal(recencySummary.hasEnoughReports, true);
assert.equal(recencySummary.usualPrice, 150);

assert.equal(
  isShopAboveUsualPrice({
    latestPrice: 115,
    usualPrice: 100,
    hasEnoughReports: true,
    recentReportCount: 3,
  }),
  false
);
assert.equal(
  isShopAboveUsualPrice({
    latestPrice: 115.01,
    usualPrice: 100,
    hasEnoughReports: true,
    recentReportCount: 3,
  }),
  true
);
assert.equal(
  isShopAboveUsualPrice({
    latestPrice: 150,
    usualPrice: 100,
    hasEnoughReports: true,
    recentReportCount: 2,
  }),
  false
);
assert.equal(
  isShopAboveUsualPrice({
    latestPrice: 150,
    usualPrice: 100,
    hasEnoughReports: false,
    recentReportCount: 5,
  }),
  false
);

const staleShopReports = [
  { id: '1', areaId: 'a', productId: 'p', shopId: 's1', shopName: 'Old Shop', normalizedPrice: 200, createdAt: daysAgo(1) },
  { id: '2', areaId: 'a', productId: 'p', shopId: 's1', shopName: 'Old Shop', normalizedPrice: 200, createdAt: daysAgo(25) },
  { id: '3', areaId: 'a', productId: 'p', shopId: 's1', shopName: 'Old Shop', normalizedPrice: 200, createdAt: daysAgo(30) },
];
const staleComparison = compareShopsForProduct(staleShopReports, {
  areaId: 'a',
  productId: 'p',
  usualPrice: 100,
  hasEnoughReports: true,
  now: fixedNow,
});
assert.equal(staleComparison[0].recentReports, 1);
assert.equal(staleComparison[0].totalReports, 3);
assert.equal(staleComparison[0].isAboveUsualPrice, false);

const demoReports = buildDemoReports(fixedNow);
const joharTown = getAreaByName('Johar Town');
const walledCity = getAreaByName('Walled City');
const atta = getProductByName('Atta Chakki (Wheat Flour)');
const sugar = getProductByName('White Sugar (Cheeni)');
const oil = getProductByName('Habib Cooking Oil');
const milk = getProductByName('Fresh Milk (Doodh)');

const attaSummary = summarizeProductPrices(demoReports, {
  areaId: joharTown.id,
  productId: atta.id,
  now: fixedNow,
});
assert.equal(attaSummary.hasEnoughReports, true);
assert.equal(attaSummary.excludedOutlierCount, 1);
assert.equal(attaSummary.shops[0].name, 'Al Madina Store');
assert.equal(attaSummary.shops[0].price, 155);
assert.equal(
  attaSummary.shops.find((s) => s.name === 'City General Store').isAboveUsualPrice,
  true
);
assert.equal(
  attaSummary.shops.find((s) => s.name === 'Al Madina Store').isAboveUsualPrice,
  false
);

const sugarSummary = summarizeProductPrices(demoReports, {
  areaId: joharTown.id,
  productId: sugar.id,
  now: fixedNow,
});
assert.equal(sugarSummary.hasEnoughReports, true);
assert.equal(sugarSummary.excludedOutlierCount, 1);
assert.equal(
  sugarSummary.shops.find((s) => s.name === 'Fresh Mart').isAboveUsualPrice,
  false
);

const oilSummary = summarizeProductPrices(demoReports, {
  areaId: joharTown.id,
  productId: oil.id,
  now: fixedNow,
});
assert.equal(oilSummary.hasEnoughReports, true);
assert.equal(
  oilSummary.shops.find((s) => s.name === 'Al Madina Store').isAboveUsualPrice,
  true
);

const milkSummary = summarizeProductPrices(demoReports, {
  areaId: joharTown.id,
  productId: milk.id,
  now: fixedNow,
});
assert.equal(milkSummary.hasEnoughReports, false);
assert.equal(milkSummary.validReportCount, 2);

const emptySummary = summarizeProductPrices(demoReports, {
  areaId: walledCity.id,
  productId: atta.id,
  now: fixedNow,
});
assert.equal(emptySummary.hasEnoughReports, false);
assert.equal(emptySummary.shops.length, 0);

const modelTownAtta = summarizeProductPrices(demoReports, {
  areaId: getAreaByName('Model Town').id,
  productId: atta.id,
  now: fixedNow,
});
assert.equal(
  modelTownAtta.shops.some((s) => s.name === 'Al Madina Store'),
  false
);

const mockCategories = [
  { id: 'c-sugar', slug: 'sugar-gur-and-sweeteners', name: 'Sugar, Gur & Sweeteners', description: '', icon: 'spoon-sugar' },
];
const mockAreas = [
  { id: 'a-jt', slug: 'johar-town', name: 'Johar Town' },
  { id: 'a-mt', slug: 'model-town', name: 'Model Town' },
];
const mockProducts = [
  { id: 'p-zero', slug: 'gur-jaggery', category_id: 'c-sugar', name: 'Gur (Jaggery)', unit: '1 kg', comparison_unit: 'kg' },
  { id: 'p-two', slug: 'shakkar-brown-sugar', category_id: 'c-sugar', name: 'Shakkar (Brown Sugar)', unit: '1 kg', comparison_unit: 'kg' },
  { id: 'p-sugar', slug: 'white-sugar-cheeni', category_id: 'c-sugar', name: 'White Sugar (Cheeni)', unit: '1 kg', comparison_unit: 'kg' },
];
const mockDbReports = [
  { id: 'd1', product_id: 'p-two', area_id: 'a-jt', shop_id: 's1', quantity: 1, quantity_unit: 'kg', original_price: 220, normalized_price: 220, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), shops: { id: 's1', name: 'Shop One' } },
  { id: 'd2', product_id: 'p-two', area_id: 'a-jt', shop_id: 's2', quantity: 1, quantity_unit: 'kg', original_price: 230, normalized_price: 230, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(2), shops: { id: 's2', name: 'Shop Two' } },
  { id: 'd3', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's1', quantity: 1, quantity_unit: 'kg', original_price: 170, normalized_price: 170, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), shops: { id: 's1', name: 'Shop One' } },
  { id: 'd4', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's2', quantity: 1, quantity_unit: 'kg', original_price: 176, normalized_price: 176, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(2), shops: { id: 's2', name: 'Shop Two' } },
  { id: 'd5', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's3', quantity: 1, quantity_unit: 'kg', original_price: 180, normalized_price: 180, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(3), shops: { id: 's3', name: 'Shop Three' } },
  { id: 'd6', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's4', quantity: 1, quantity_unit: 'kg', original_price: 150, normalized_price: 150, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(45), shops: { id: 's4', name: 'Old Shop' } },
  { id: 'd7', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's1', quantity: 1, quantity_unit: 'kg', original_price: 1900, normalized_price: 1900, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), shops: { id: 's1', name: 'Shop One' } },
  { id: 'd8', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's2', quantity: 1, quantity_unit: 'kg', original_price: 99, normalized_price: 99, comparison_unit: 'kg', is_approved: false, created_at: daysAgo(1), shops: { id: 's2', name: 'Shop Two' } },
  { id: 'd9', product_id: 'p-sugar', area_id: 'a-mt', shop_id: 's9', quantity: 1, quantity_unit: 'kg', original_price: 250, normalized_price: 250, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), shops: { id: 's9', name: 'Model Town Shop' } },
];

const createMockSupabaseClient = (rows) => ({
  from: (table) => {
    const filters = [];
    const applyFilters = (items) =>
      items.filter((item) =>
        filters.every(([type, field, value]) => {
          if (type === 'eq') return item[field] === value;
          if (type === 'in') return value.includes(item[field]);
          return true;
        })
      );
    const getData = () => {
      if (table === 'categories') return applyFilters(mockCategories);
      if (table === 'areas') return applyFilters(mockAreas);
      if (table === 'products') return applyFilters(mockProducts);
      if (table === 'price_reports') return applyFilters(rows);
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
      order: async () => ({ data: getData(), error: null }),
      maybeSingle: async () => ({ data: getData()[0] || null, error: null }),
    };
    return chain;
  },
});

const mappedUnapproved = mapDbReportToCalculationReport(mockDbReports[7]);
assert.equal(mappedUnapproved.isApproved, false);
assert.equal(
  calculateUsualPrice([mappedUnapproved], { now: fixedNow }).totalReportCount,
  0
);

const mockSupabase = createMockSupabaseClient(mockDbReports);
const integrationHome = await fetchHomePriceData(mockSupabase, {
  areaName: 'Johar Town',
  featuredProductNames: ['Gur (Jaggery)', 'Shakkar (Brown Sugar)', 'White Sugar (Cheeni)'],
  now: fixedNow,
});
assert.equal(integrationHome.ok, true);

const zeroHome = integrationHome.featuredSummaries.find((s) => s.product.name === 'Gur (Jaggery)').summary;
assert.equal(zeroHome.validReportCount, 0);
assert.equal(zeroHome.hasEnoughReports, false);

const twoHome = integrationHome.featuredSummaries.find((s) => s.product.name === 'Shakkar (Brown Sugar)').summary;
assert.equal(twoHome.validReportCount, 2);
assert.equal(twoHome.hasEnoughReports, false);

const sugarHomeIntegration = integrationHome.featuredSummaries.find((s) => s.product.name === 'White Sugar (Cheeni)').summary;
const sugarItemIntegration = await fetchItemPriceData(mockSupabase, {
  areaName: 'Johar Town',
  productIdentifier: 'White Sugar (Cheeni)',
  now: fixedNow,
});
assert.equal(sugarItemIntegration.ok, true);
assert.equal(sugarHomeIntegration.usualPrice, sugarItemIntegration.summary.usualPrice);
assert.equal(sugarHomeIntegration.validReportCount, sugarItemIntegration.summary.validReportCount);
assert.equal(sugarItemIntegration.summary.hasEnoughReports, true);
assert.equal(sugarItemIntegration.summary.excludedOutlierCount, 2);
assert.equal(sugarItemIntegration.summary.validReportCount, 3);
assert.equal(sugarItemIntegration.summary.usualPrice, 176);
assert.equal(
  sugarItemIntegration.summary.shops.some((s) => s.name === 'Model Town Shop'),
  false
);
assert.equal(sugarItemIntegration.summary.shops[0].price, 170);
assert.equal(sugarItemIntegration.summary.shops[1].price, 176);
assert.equal(sugarItemIntegration.summary.shops[2].price, 180);

// Commit 10: area isolation, product isolation, valid approved reports,
// latest shop prices, cheapest-first sorting, and empty-area handling.
assert.equal(
  mapDbReportToCalculationReport({ ...mockDbReports[2], is_approved: null }).isApproved,
  false
);
assert.equal(
  mapDbReportToCalculationReport({ ...mockDbReports[2], is_approved: undefined }).isApproved,
  false
);

const emptyProductIdsResult = await fetchAreaReports(mockSupabase, {
  areaId: 'a-jt',
  productIds: [],
});
assert.equal(emptyProductIdsResult.error, null);
assert.deepEqual(emptyProductIdsResult.data, []);

// Defensive filtering even if a response ignores query filters.
const unfilteredMockClient = {
  from: () => {
    const chain = {
      select: () => chain,
      eq: () => chain,
      in: () => chain,
      order: async () => ({
        data: [
          { id: 'u1', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's1', quantity: 1, quantity_unit: 'kg', original_price: 175, normalized_price: 175, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), shops: { id: 's1', area_id: 'a-jt', name: 'Valid JT Shop' } },
          { id: 'u2', product_id: 'p-sugar', area_id: 'a-mt', shop_id: 's9', quantity: 1, quantity_unit: 'kg', original_price: 140, normalized_price: 140, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), shops: { id: 's9', area_id: 'a-mt', name: 'Wrong Area Shop' } },
          { id: 'u3', product_id: 'p-two', area_id: 'a-jt', shop_id: 's2', quantity: 1, quantity_unit: 'kg', original_price: 130, normalized_price: 130, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), shops: { id: 's2', area_id: 'a-jt', name: 'Wrong Product Shop' } },
          { id: 'u4', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's3', quantity: 1, quantity_unit: 'kg', original_price: 120, normalized_price: 120, comparison_unit: 'kg', is_approved: false, created_at: daysAgo(1), shops: { id: 's3', area_id: 'a-jt', name: 'Unapproved Shop' } },
          { id: 'u5', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's4', quantity: 1, quantity_unit: 'kg', original_price: 125, normalized_price: 125, comparison_unit: 'kg', is_approved: null, created_at: daysAgo(1), shops: { id: 's4', area_id: 'a-jt', name: 'Null Approval Shop' } },
          { id: 'u6', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's5', quantity: 1, quantity_unit: 'kg', original_price: 110, normalized_price: 110, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), shops: { id: 's5', area_id: 'a-mt', name: 'Mismatched Shop Area' } },
        ],
        error: null,
      }),
    };
    return chain;
  },
};

const defensiveFetch = await fetchAreaReports(unfilteredMockClient, {
  areaId: 'a-jt',
  productId: 'p-sugar',
});
assert.equal(defensiveFetch.error, null);
assert.deepEqual(
  defensiveFetch.data.map((r) => r.shopName),
  ['Valid JT Shop']
);

const comparisonDataset = [
  // Shop A: older cheaper price (160) should be replaced by latest valid price (182),
  // while newer unapproved (100), invalid price (0), invalid date, and typo outlier (1900) are ignored.
  { id: 'c1', areaId: 'a-jt', productId: 'p-sugar', shopId: 's-a', shopAreaId: 'a-jt', shopName: 'Alpha Mart', normalizedPrice: 182, isApproved: true, createdAt: daysAgo(1) },
  { id: 'c2', areaId: 'a-jt', productId: 'p-sugar', shopId: 's-a', shopAreaId: 'a-jt', shopName: 'Alpha Mart', normalizedPrice: 160, isApproved: true, createdAt: daysAgo(6) },
  { id: 'c3', areaId: 'a-jt', productId: 'p-sugar', shopId: 's-a', shopAreaId: 'a-jt', shopName: 'Alpha Mart', normalizedPrice: 100, isApproved: false, createdAt: daysAgo(0.1) },
  { id: 'c4', areaId: 'a-jt', productId: 'p-sugar', shopId: 's-a', shopAreaId: 'a-jt', shopName: 'Alpha Mart', normalizedPrice: 0, isApproved: true, createdAt: daysAgo(0.1) },
  { id: 'c5', areaId: 'a-jt', productId: 'p-sugar', shopId: 's-a', shopAreaId: 'a-jt', shopName: 'Alpha Mart', normalizedPrice: 150, isApproved: true, createdAt: 'not-a-date' },
  { id: 'c6', areaId: 'a-jt', productId: 'p-sugar', shopId: 's-a', shopAreaId: 'a-jt', shopName: 'Alpha Mart', normalizedPrice: 1900, isApproved: true, createdAt: daysAgo(0.2) },
  // Shop B and Shop C: tied at Rs. 175 -> alphabetical tie-break (Bazaar Fresh before Corner Store).
  { id: 'c7', areaId: 'a-jt', productId: 'p-sugar', shopId: 's-c', shopAreaId: 'a-jt', shopName: 'Corner Store', normalizedPrice: 175, isApproved: true, createdAt: daysAgo(2) },
  { id: 'c8', areaId: 'a-jt', productId: 'p-sugar', shopId: 's-b', shopAreaId: 'a-jt', shopName: 'Bazaar Fresh', normalizedPrice: 175, isApproved: true, createdAt: daysAgo(3) },
  // Shop D: cheapest at Rs. 170 (older report 185 ignored).
  { id: 'c9', areaId: 'a-jt', productId: 'p-sugar', shopId: 's-d', shopAreaId: 'a-jt', shopName: 'Daily Kiryana', normalizedPrice: 185, isApproved: true, createdAt: daysAgo(5) },
  { id: 'c10', areaId: 'a-jt', productId: 'p-sugar', shopId: 's-d', shopAreaId: 'a-jt', shopName: 'Daily Kiryana', normalizedPrice: 170, isApproved: true, createdAt: daysAgo(1) },
  // Same shop & area, different product -> must NOT leak into p-sugar comparison.
  { id: 'c11', areaId: 'a-jt', productId: 'p-two', shopId: 's-a', shopAreaId: 'a-jt', shopName: 'Alpha Mart', normalizedPrice: 120, isApproved: true, createdAt: daysAgo(0.1) },
  { id: 'c12', areaId: 'a-jt', productId: 'p-two', shopId: 's-other-prod', shopAreaId: 'a-jt', shopName: 'Shakkar Only Shop', normalizedPrice: 210, isApproved: true, createdAt: daysAgo(1) },
  // Different area, same product -> must NOT leak into a-jt comparison.
  { id: 'c13', areaId: 'a-mt', productId: 'p-sugar', shopId: 's-mt-1', shopAreaId: 'a-mt', shopName: 'Model Town Mart', normalizedPrice: 140, isApproved: true, createdAt: daysAgo(0.5) },
  // Mismatched shopAreaId -> must be excluded.
  { id: 'c14', areaId: 'a-jt', productId: 'p-sugar', shopId: 's-leak', shopAreaId: 'a-mt', shopName: 'Cross Area Leak', normalizedPrice: 130, isApproved: true, createdAt: daysAgo(0.5) },
];

const jtSugarComparison = summarizeProductPrices(comparisonDataset, {
  areaId: 'a-jt',
  productId: 'p-sugar',
  now: fixedNow,
});
assert.equal(jtSugarComparison.hasEnoughReports, true);
assert.equal(jtSugarComparison.excludedOutlierCount, 1);
assert.deepEqual(
  jtSugarComparison.shops.map((s) => ({ name: s.name, price: s.price })),
  [
    { name: 'Daily Kiryana', price: 170 },
    { name: 'Bazaar Fresh', price: 175 },
    { name: 'Corner Store', price: 175 },
    { name: 'Alpha Mart', price: 182 },
  ]
);

const jtShakkarComparison = summarizeProductPrices(comparisonDataset, {
  areaId: 'a-jt',
  productId: 'p-two',
  now: fixedNow,
});
assert.equal(jtShakkarComparison.hasEnoughReports, false);
assert.deepEqual(
  jtShakkarComparison.shops.map((s) => ({ name: s.name, price: s.price })),
  [
    { name: 'Alpha Mart', price: 120 },
    { name: 'Shakkar Only Shop', price: 210 },
  ]
);

const mtSugarComparison = summarizeProductPrices(comparisonDataset, {
  areaId: 'a-mt',
  productId: 'p-sugar',
  now: fixedNow,
});
assert.equal(mtSugarComparison.hasEnoughReports, false);
assert.deepEqual(
  mtSugarComparison.shops.map((s) => ({ name: s.name, price: s.price })),
  [{ name: 'Model Town Mart', price: 140 }]
);

// Area switching via Supabase query helper returns fresh area-specific shop lists
// and handles areas with zero reports gracefully with no demo fallback.
const areaSwitchAreas = [
  ...mockAreas,
  { id: 'a-wc', slug: 'walled-city', name: 'Walled City' },
];
const areaSwitchReports = [
  { id: 'as1', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's1', quantity: 1, quantity_unit: 'kg', original_price: 180, normalized_price: 180, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), shops: { id: 's1', area_id: 'a-jt', name: 'JT Expensive' } },
  { id: 'as2', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's2', quantity: 1, quantity_unit: 'kg', original_price: 165, normalized_price: 165, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), shops: { id: 's2', area_id: 'a-jt', name: 'JT Cheap' } },
  { id: 'as3', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's2', quantity: 1, quantity_unit: 'kg', original_price: 155, normalized_price: 155, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(4), shops: { id: 's2', area_id: 'a-jt', name: 'JT Cheap' } },
  { id: 'as4', product_id: 'p-sugar', area_id: 'a-mt', shop_id: 's9', quantity: 1, quantity_unit: 'kg', original_price: 192, normalized_price: 192, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), shops: { id: 's9', area_id: 'a-mt', name: 'MT Store' } },
];
const areaSwitchClient = {
  from: (table) => {
    const filters = [];
    const applyFilters = (items) =>
      items.filter((item) =>
        filters.every(([type, field, value]) => {
          if (type === 'eq') return item[field] === value;
          if (type === 'in') return value.includes(item[field]);
          return true;
        })
      );
    const getData = () => {
      if (table === 'categories') return applyFilters(mockCategories);
      if (table === 'areas') return applyFilters(areaSwitchAreas);
      if (table === 'products') return applyFilters(mockProducts);
      if (table === 'price_reports') return applyFilters(areaSwitchReports);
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
      order: async () => ({ data: getData(), error: null }),
      maybeSingle: async () => ({ data: getData()[0] || null, error: null }),
    };
    return chain;
  },
};

const switchedJt = await fetchItemPriceData(areaSwitchClient, {
  areaName: 'Johar Town',
  productIdentifier: 'White Sugar (Cheeni)',
  now: fixedNow,
});
const switchedMt = await fetchItemPriceData(areaSwitchClient, {
  areaName: 'Model Town',
  productIdentifier: 'White Sugar (Cheeni)',
  now: fixedNow,
});
const switchedEmpty = await fetchItemPriceData(areaSwitchClient, {
  areaName: 'Walled City',
  productIdentifier: 'White Sugar (Cheeni)',
  now: fixedNow,
});

assert.equal(switchedJt.ok, true);
assert.deepEqual(
  switchedJt.summary.shops.map((s) => ({ name: s.name, price: s.price })),
  [
    { name: 'JT Cheap', price: 165 },
    { name: 'JT Expensive', price: 180 },
  ]
);
assert.equal(switchedMt.ok, true);
assert.deepEqual(
  switchedMt.summary.shops.map((s) => ({ name: s.name, price: s.price })),
  [{ name: 'MT Store', price: 192 }]
);
assert.equal(switchedEmpty.ok, true);
assert.equal(switchedEmpty.summary.hasEnoughReports, false);
assert.equal(switchedEmpty.summary.validReportCount, 0);
assert.deepEqual(switchedEmpty.summary.shops, []);

// Commit 11: above-usual-price indicator boundary, recency, approval, outlier,
// product/area change, and Home vs. Item Prices parity tests.
const boundaryPairs = [
  [100, 115, 115.01],
  [160, 184, 184.01],
  [176, 202.4, 202.41],
  [200, 230, 230.01],
];
for (const [usual, exactLimit, justAbove] of boundaryPairs) {
  assert.equal(
    isShopAboveUsualPrice({
      latestPrice: exactLimit,
      usualPrice: usual,
      hasEnoughReports: true,
      recentReportCount: 3,
    }),
    false
  );
  assert.equal(
    isShopAboveUsualPrice({
      latestPrice: justAbove,
      usualPrice: usual,
      hasEnoughReports: true,
      recentReportCount: 3,
    }),
    true
  );
}

assert.equal(
  isShopAboveUsualPrice({
    latestPrice: 150,
    usualPrice: 100,
    hasEnoughReports: true,
    recentReportCount: NaN,
  }),
  false
);
assert.equal(
  isShopAboveUsualPrice({
    latestPrice: 150,
    usualPrice: 100,
    hasEnoughReports: true,
    recentReportCount: 3,
    thresholdRatio: 0,
  }),
  false
);

// Non-qualifying vs qualifying shops across area/product switches.
const indicatorAreas = [...mockAreas];
const indicatorReports = [
  // Johar Town Sugar baseline (weighted median usual price = 160):
  { id: 'i1', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-b1', quantity: 1, quantity_unit: 'kg', original_price: 158, normalized_price: 158, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), shops: { id: 's-b1', area_id: 'a-jt', name: 'Base Mart 1' } },
  { id: 'i2', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-b2', quantity: 1, quantity_unit: 'kg', original_price: 160, normalized_price: 160, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(2), shops: { id: 's-b2', area_id: 'a-jt', name: 'Base Mart 2' } },
  { id: 'i3', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-b3', quantity: 1, quantity_unit: 'kg', original_price: 160, normalized_price: 160, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(2), shops: { id: 's-b3', area_id: 'a-jt', name: 'Base Mart 3' } },
  { id: 'i4', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-b4', quantity: 1, quantity_unit: 'kg', original_price: 160, normalized_price: 160, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(3), shops: { id: 's-b4', area_id: 'a-jt', name: 'Base Mart 4' } },
  { id: 'i5', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-b5', quantity: 1, quantity_unit: 'kg', original_price: 160, normalized_price: 160, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(3), shops: { id: 's-b5', area_id: 'a-jt', name: 'Base Mart 5' } },
  { id: 'i6', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-b6', quantity: 1, quantity_unit: 'kg', original_price: 159, normalized_price: 159, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(4), shops: { id: 's-b6', area_id: 'a-jt', name: 'Base Mart 6' } },
  { id: 'i7', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-b7', quantity: 1, quantity_unit: 'kg', original_price: 160, normalized_price: 160, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(4), shops: { id: 's-b7', area_id: 'a-jt', name: 'Base Mart 7' } },
  { id: 'i8', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-b8', quantity: 1, quantity_unit: 'kg', original_price: 158, normalized_price: 158, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(5), shops: { id: 's-b8', area_id: 'a-jt', name: 'Base Mart 8' } },
  { id: 'i9', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-b9', quantity: 1, quantity_unit: 'kg', original_price: 160, normalized_price: 160, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(5), shops: { id: 's-b9', area_id: 'a-jt', name: 'Base Mart 9' } },
  { id: 'i10', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-b10', quantity: 1, quantity_unit: 'kg', original_price: 160, normalized_price: 160, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(6), shops: { id: 's-b10', area_id: 'a-jt', name: 'Base Mart 10' } },
  { id: 'i11', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-b11', quantity: 1, quantity_unit: 'kg', original_price: 160, normalized_price: 160, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(6), shops: { id: 's-b11', area_id: 'a-jt', name: 'Base Mart 11' } },
  { id: 'i12', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-b12', quantity: 1, quantity_unit: 'kg', original_price: 159, normalized_price: 159, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(6), shops: { id: 's-b12', area_id: 'a-jt', name: 'Base Mart 12' } },
  { id: 'i13', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-b13', quantity: 1, quantity_unit: 'kg', original_price: 160, normalized_price: 160, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(6), shops: { id: 's-b13', area_id: 'a-jt', name: 'Base Mart 13' } },
  { id: 'i13b', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-b14', quantity: 1, quantity_unit: 'kg', original_price: 160, normalized_price: 160, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(6), shops: { id: 's-b14', area_id: 'a-jt', name: 'Base Mart 14' } },
  { id: 'i13c', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-b15', quantity: 1, quantity_unit: 'kg', original_price: 159, normalized_price: 159, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(6), shops: { id: 's-b15', area_id: 'a-jt', name: 'Base Mart 15' } },
  // Shop 1: 3 recent valid approved reports, latest 184 (exact 15% of 160) -> NOT flagged.
  { id: 'i14', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-exact', quantity: 1, quantity_unit: 'kg', original_price: 184, normalized_price: 184, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), shops: { id: 's-exact', area_id: 'a-jt', name: 'Exact 15 Shop' } },
  { id: 'i15', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-exact', quantity: 1, quantity_unit: 'kg', original_price: 186, normalized_price: 186, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(2), shops: { id: 's-exact', area_id: 'a-jt', name: 'Exact 15 Shop' } },
  { id: 'i16', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-exact', quantity: 1, quantity_unit: 'kg', original_price: 185, normalized_price: 185, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(3), shops: { id: 's-exact', area_id: 'a-jt', name: 'Exact 15 Shop' } },
  // Shop 2: 3 recent valid approved reports, latest 185 (> 15% of 160) -> FLAGGED.
  { id: 'i17', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-high', quantity: 1, quantity_unit: 'kg', original_price: 185, normalized_price: 185, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), shops: { id: 's-high', area_id: 'a-jt', name: 'High Price Shop' } },
  { id: 'i18', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-high', quantity: 1, quantity_unit: 'kg', original_price: 188, normalized_price: 188, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(2), shops: { id: 's-high', area_id: 'a-jt', name: 'High Price Shop' } },
  { id: 'i19', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-high', quantity: 1, quantity_unit: 'kg', original_price: 190, normalized_price: 190, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(3), shops: { id: 's-high', area_id: 'a-jt', name: 'High Price Shop' } },
  // Shop 3: 2 recent approved + 1 recent unapproved at 195 -> NOT flagged (only 2 valid approved).
  { id: 'i20', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-unapp', quantity: 1, quantity_unit: 'kg', original_price: 195, normalized_price: 195, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), shops: { id: 's-unapp', area_id: 'a-jt', name: 'Unapproved Mix Shop' } },
  { id: 'i21', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-unapp', quantity: 1, quantity_unit: 'kg', original_price: 195, normalized_price: 195, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(2), shops: { id: 's-unapp', area_id: 'a-jt', name: 'Unapproved Mix Shop' } },
  { id: 'i22', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-unapp', quantity: 1, quantity_unit: 'kg', original_price: 195, normalized_price: 195, comparison_unit: 'kg', is_approved: false, created_at: daysAgo(3), shops: { id: 's-unapp', area_id: 'a-jt', name: 'Unapproved Mix Shop' } },
  // Shop 4: 2 recent + 1 stale (15 days) at 195 -> NOT flagged (only 2 recent).
  { id: 'i23', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-stale', quantity: 1, quantity_unit: 'kg', original_price: 195, normalized_price: 195, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), shops: { id: 's-stale', area_id: 'a-jt', name: 'Stale Mix Shop' } },
  { id: 'i24', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-stale', quantity: 1, quantity_unit: 'kg', original_price: 195, normalized_price: 195, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(2), shops: { id: 's-stale', area_id: 'a-jt', name: 'Stale Mix Shop' } },
  { id: 'i25', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-stale', quantity: 1, quantity_unit: 'kg', original_price: 195, normalized_price: 195, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(15), shops: { id: 's-stale', area_id: 'a-jt', name: 'Stale Mix Shop' } },
  // Shop 5: 3 recent, older 200 but latest dropped to 162 -> NOT flagged.
  { id: 'i26', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-drop', quantity: 1, quantity_unit: 'kg', original_price: 162, normalized_price: 162, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), shops: { id: 's-drop', area_id: 'a-jt', name: 'Price Drop Shop' } },
  { id: 'i27', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-drop', quantity: 1, quantity_unit: 'kg', original_price: 200, normalized_price: 200, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(2), shops: { id: 's-drop', area_id: 'a-jt', name: 'Price Drop Shop' } },
  { id: 'i28', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-drop', quantity: 1, quantity_unit: 'kg', original_price: 198, normalized_price: 198, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(3), shops: { id: 's-drop', area_id: 'a-jt', name: 'Price Drop Shop' } },
  // Different product (Shakkar) with only 2 reports total -> NO shop flagged.
  { id: 'i29', product_id: 'p-two', area_id: 'a-jt', shop_id: 's-high', quantity: 1, quantity_unit: 'kg', original_price: 260, normalized_price: 260, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), shops: { id: 's-high', area_id: 'a-jt', name: 'High Price Shop' } },
  { id: 'i30', product_id: 'p-two', area_id: 'a-jt', shop_id: 's-high', quantity: 1, quantity_unit: 'kg', original_price: 270, normalized_price: 270, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(2), shops: { id: 's-high', area_id: 'a-jt', name: 'High Price Shop' } },
  // Model Town Sugar with 3 recent reports for same price 190 (all at 190 -> usual 190) -> NOT flagged.
  { id: 'i31', product_id: 'p-sugar', area_id: 'a-mt', shop_id: 's-mt-h', quantity: 1, quantity_unit: 'kg', original_price: 190, normalized_price: 190, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), shops: { id: 's-mt-h', area_id: 'a-mt', name: 'MT Regular Shop' } },
  { id: 'i32', product_id: 'p-sugar', area_id: 'a-mt', shop_id: 's-mt-h', quantity: 1, quantity_unit: 'kg', original_price: 190, normalized_price: 190, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(2), shops: { id: 's-mt-h', area_id: 'a-mt', name: 'MT Regular Shop' } },
  { id: 'i33', product_id: 'p-sugar', area_id: 'a-mt', shop_id: 's-mt-h', quantity: 1, quantity_unit: 'kg', original_price: 190, normalized_price: 190, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(3), shops: { id: 's-mt-h', area_id: 'a-mt', name: 'MT Regular Shop' } },
];

const indicatorClient = {
  from: (table) => {
    const filters = [];
    const applyFilters = (items) =>
      items.filter((item) =>
        filters.every(([type, field, value]) => {
          if (type === 'eq') return item[field] === value;
          if (type === 'in') return value.includes(item[field]);
          return true;
        })
      );
    const getData = () => {
      if (table === 'categories') return applyFilters(mockCategories);
      if (table === 'areas') return applyFilters(indicatorAreas);
      if (table === 'products') return applyFilters(mockProducts);
      if (table === 'price_reports') return applyFilters(indicatorReports);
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
      order: async () => ({ data: getData(), error: null }),
      maybeSingle: async () => ({ data: getData()[0] || null, error: null }),
    };
    return chain;
  },
};

const [indHomeJt, indItemJt, indItemShakkar, indItemMt] = await Promise.all([
  fetchHomePriceData(indicatorClient, {
    areaName: 'Johar Town',
    featuredProductNames: ['White Sugar (Cheeni)', 'Shakkar (Brown Sugar)'],
    now: fixedNow,
  }),
  fetchItemPriceData(indicatorClient, {
    areaName: 'Johar Town',
    productIdentifier: 'White Sugar (Cheeni)',
    now: fixedNow,
  }),
  fetchItemPriceData(indicatorClient, {
    areaName: 'Johar Town',
    productIdentifier: 'Shakkar (Brown Sugar)',
    now: fixedNow,
  }),
  fetchItemPriceData(indicatorClient, {
    areaName: 'Model Town',
    productIdentifier: 'White Sugar (Cheeni)',
    now: fixedNow,
  }),
]);

assert.equal(indHomeJt.ok, true);
assert.equal(indItemJt.ok, true);
assert.equal(indItemJt.summary.usualPrice, 160);
assert.equal(indItemJt.summary.hasEnoughReports, true);

const indHomeSugar = indHomeJt.featuredSummaries.find((s) => s.product.name === 'White Sugar (Cheeni)').summary;
assert.equal(indHomeSugar.usualPrice, indItemJt.summary.usualPrice);
assert.equal(indHomeSugar.validReportCount, indItemJt.summary.validReportCount);
assert.equal(indHomeSugar.aboveUsualPriceCount, indItemJt.summary.aboveUsualPriceCount);

const shopByName = (summary, name) => summary.shops.find((s) => s.name === name);
assert.equal(shopByName(indItemJt.summary, 'Exact 15 Shop').isAboveUsualPrice, false);
assert.equal(shopByName(indItemJt.summary, 'High Price Shop').isAboveUsualPrice, true);
assert.equal(shopByName(indItemJt.summary, 'Unapproved Mix Shop').isAboveUsualPrice, false);
assert.equal(shopByName(indItemJt.summary, 'Stale Mix Shop').isAboveUsualPrice, false);
assert.equal(shopByName(indItemJt.summary, 'Price Drop Shop').isAboveUsualPrice, false);
assert.equal(indItemJt.summary.aboveUsualPriceCount, 1);

assert.equal(indItemShakkar.summary.hasEnoughReports, false);
assert.equal(indItemShakkar.summary.aboveUsualPriceCount, 0);
assert.equal(indItemMt.summary.aboveUsualPriceCount, 0);

// Commit 12: connected end-to-end Home -> Choose Area -> Home -> Item Prices
// -> Report Price -> Send -> Home refresh workflow (stateful mock DB).
const wfDb = {
  categories: [...mockCategories],
  areas: [...mockAreas],
  products: [...mockProducts],
  shops: [
    { id: 'wf-s1', area_id: 'a-jt', name: 'Al Madina Store', name_normalized: 'al madina store', created_by: null },
  ],
  reports: [
    { id: 'wf-r1', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 'wf-s1', submitted_by: 'u-initial', quantity: 500, quantity_unit: 'g', original_price: 88, normalized_price: 176, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1) },
  ],
};
let wfSignInCount = 0;
let wfFailNextInsert = false;

const workflowClient = {
  auth: {
    getSession: async () => ({
      data: {
        session: {
          user: { id: 'wf-registered-user', email: 'wf-user@example.com', is_anonymous: false },
          expires_at: Math.floor(Date.now() / 1000) + 3600,
        },
      },
      error: null,
    }),
    signInAnonymously: async () => {
      wfSignInCount += 1;
      return { data: null, error: new Error('Should reuse session') };
    },
  },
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
      if (table === 'categories') return apply(wfDb.categories);
      if (table === 'areas') return apply(wfDb.areas);
      if (table === 'products') return apply(wfDb.products);
      if (table === 'shops') return apply(wfDb.shops);
      if (table === 'price_reports') {
        return apply(wfDb.reports).map((r) => {
          const shop = wfDb.shops.find((s) => s.id === r.shop_id);
          return { ...r, shops: shop ? { id: shop.id, area_id: shop.area_id, name: shop.name } : null };
        });
      }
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
      insert: (payload) => ({
        select: () => ({
          single: async () => {
            if (table === 'shops') {
              const normalized = payload.name.trim().toLowerCase();
              const dup = wfDb.shops.find(
                (s) => s.area_id === payload.area_id && s.name_normalized === normalized
              );
              if (dup) {
                return { data: null, error: { code: '23505', message: 'duplicate shop' } };
              }
              const created = {
                id: `wf-s-${wfDb.shops.length + 1}`,
                area_id: payload.area_id,
                name: payload.name,
                name_normalized: normalized,
                created_by: payload.created_by,
              };
              wfDb.shops.push(created);
              return { data: created, error: null };
            }
            if (table === 'price_reports') {
              if (wfFailNextInsert) {
                wfFailNextInsert = false;
                return { data: null, error: new Error('Network request failed') };
              }
              const created = {
                id: `wf-r-${wfDb.reports.length + 1}`,
                ...payload,
                is_approved: true,
                created_at: daysAgo(0),
              };
              wfDb.reports.push(created);
              return { data: created, error: null };
            }
            return { data: null, error: new Error('Unsupported table') };
          },
        }),
      }),
    };
    return chain;
  },
};

const wfAreas = await fetchAreas(workflowClient);
assert.equal(wfAreas.error, null);
assert.equal(wfAreas.data.length, 2);

const wfHomeBefore = await fetchHomePriceData(workflowClient, {
  areaName: 'Johar Town',
  featuredProductNames: ['White Sugar (Cheeni)'],
  now: fixedNow,
});
assert.equal(wfHomeBefore.ok, true);
assert.equal(wfHomeBefore.featuredSummaries[0].summary.validReportCount, 1);
assert.equal(wfHomeBefore.featuredSummaries[0].summary.hasEnoughReports, false);

const wfItemBefore = await fetchItemPriceData(workflowClient, {
  areaName: 'Johar Town',
  productIdentifier: 'White Sugar (Cheeni)',
  now: fixedNow,
});
assert.equal(wfItemBefore.summary.shops.length, 1);

const wfShopsBefore = await fetchShopsForArea(workflowClient, 'Johar Town');
assert.equal(wfShopsBefore.shops.length, 1);

const sugarCatalogProduct = getProductByName('White Sugar (Cheeni)');

wfFailNextInsert = true;
const wfFailedSubmit = await submitPriceReport(workflowClient, {
  areaName: 'Johar Town',
  product: sugarCatalogProduct,
  selectedShop: 'Other Shop',
  newShopName: 'Madni Grocery',
  quantity: '2 kg',
  price: '340',
});
assert.equal(wfFailedSubmit.ok, false);
assert.equal(wfFailedSubmit.title, 'Report not sent');
assert.equal(wfDb.reports.length, 1);

// Retry with same shop name reuses the shop created cleanly without duplicates.
const wfSecondSubmit = await submitPriceReport(workflowClient, {
  areaName: 'Johar Town',
  product: sugarCatalogProduct,
  selectedShop: 'Other Shop',
  newShopName: 'Madni Grocery',
  quantity: '2 kg',
  price: '340',
});
assert.equal(wfSecondSubmit.ok, true);
assert.equal(wfSecondSubmit.shopCreated, false);
assert.equal(wfSecondSubmit.area.name, 'Johar Town');
assert.equal(wfSecondSubmit.product.name, 'White Sugar (Cheeni)');
assert.equal(wfSecondSubmit.normalized.normalizedPrice, 170);

const wfThirdSubmit = await submitPriceReport(workflowClient, {
  areaName: 'Johar Town',
  product: sugarCatalogProduct,
  selectedShop: 'Other Shop',
  newShopName: 'Green Mart',
  quantity: '1 kg',
  price: '174',
});
assert.equal(wfThirdSubmit.ok, true);
assert.equal(wfThirdSubmit.shopCreated, true);
assert.equal(wfSignInCount, 0);

const [wfHomeAfter, wfItemAfter, wfMtAfter] = await Promise.all([
  fetchHomePriceData(workflowClient, {
    areaName: 'Johar Town',
    featuredProductNames: ['White Sugar (Cheeni)'],
    now: fixedNow,
  }),
  fetchItemPriceData(workflowClient, {
    areaName: 'Johar Town',
    productIdentifier: 'White Sugar (Cheeni)',
    now: fixedNow,
  }),
  fetchItemPriceData(workflowClient, {
    areaName: 'Model Town',
    productIdentifier: 'White Sugar (Cheeni)',
    now: fixedNow,
  }),
]);
assert.equal(wfHomeAfter.featuredSummaries[0].summary.validReportCount, 3);
assert.equal(wfHomeAfter.featuredSummaries[0].summary.hasEnoughReports, true);
assert.equal(wfHomeAfter.featuredSummaries[0].summary.usualPrice, 174);
assert.equal(wfItemAfter.summary.usualPrice, 174);
assert.deepEqual(
  wfItemAfter.summary.shops.map((s) => ({ name: s.name, price: s.price })),
  [
    { name: 'Madni Grocery', price: 170 },
    { name: 'Green Mart', price: 174 },
    { name: 'Al Madina Store', price: 176 },
  ]
);
assert.equal(wfMtAfter.summary.validReportCount, 0);
assert.deepEqual(wfMtAfter.summary.shops, []);

// Commit 13: missing data, thrown network errors, safe friendly messages,
// invalid parameters, and shop lookup/creation failures.
const throwingClient = {
  auth: {
    getSession: async () => {
      throw new Error('FATAL: password authentication failed for user postgres');
    },
  },
  from: () => {
    const chain = {
      select: () => chain,
      eq: () => chain,
      in: () => chain,
      order: async () => {
        throw new Error('TypeError: Network request failed at stack:123');
      },
      maybeSingle: async () => {
        throw new Error('PGRST999 internal relation public.secret_table');
      },
      insert: () => ({
        select: () => ({
          single: async () => {
            throw new Error('duplicate key value violates unique constraint');
          },
        }),
      }),
    };
    return chain;
  },
};

const [tCats, tAreas, tProds, tReports, tShops, tResolveArea, tResolveProd, tFindShop, tSubmit] =
  await Promise.all([
    fetchCategories(throwingClient),
    fetchAreas(throwingClient),
    fetchProducts(throwingClient),
    fetchAreaReports(throwingClient, { areaId: 'a-jt' }),
    fetchShopsForArea(throwingClient, 'Johar Town'),
    resolveAreaRecord(throwingClient, 'Johar Town'),
    resolveProductRecord(throwingClient, sugarCatalogProduct),
    findOrCreateShop(throwingClient, { areaId: 'a-jt', shopName: 'Test Shop', userId: 'u1' }),
    submitPriceReport(throwingClient, {
      areaName: 'Johar Town',
      product: sugarCatalogProduct,
      selectedShop: 'Al Madina Store',
      newShopName: '',
      quantity: '1 kg',
      price: '175',
    }),
  ]);

assert.ok(tCats.error && tCats.errorMessage === LOAD_PRICES_ERROR_MESSAGE);
assert.ok(tAreas.error && tAreas.errorMessage === LOAD_PRICES_ERROR_MESSAGE);
assert.ok(tProds.error && tProds.errorMessage === LOAD_PRICES_ERROR_MESSAGE);
assert.ok(tReports.error && tReports.errorMessage === LOAD_PRICES_ERROR_MESSAGE);
assert.ok(tShops.error && !tShops.errorMessage.includes('PGRST999') && !tShops.errorMessage.includes('secret_table'));
assert.ok(tResolveArea.error && !tResolveArea.errorMessage.includes('PGRST999'));
assert.ok(tResolveProd.error && !tResolveProd.errorMessage.includes('PGRST999'));
assert.ok(tFindShop.error && !tFindShop.errorMessage.includes('PGRST999'));
assert.equal(tSubmit.ok, false);
assert.equal(tSubmit.title, 'Report not sent');
assert.ok(!tSubmit.error.includes('postgres') && !tSubmit.error.includes('FATAL'));

// Internal DB messages must never leak through friendly helpers.
const leakyError = new Error('relation "public.price_reports" column "submitted_by" violates check');
assert.equal(getFriendlyLoadErrorMessage(leakyError), LOAD_PRICES_ERROR_MESSAGE);
assert.equal(getFriendlyReportErrorMessage(leakyError), 'Could not save your price report. Please try again.');
assert.ok(!getFriendlyReportErrorMessage({ code: '23505', message: 'idx_shops_unique_per_area' }).includes('idx_shops'));
assert.ok(!getFriendlyReportErrorMessage({ code: '23503', message: 'fk_price_reports_shop' }).includes('fk_price'));
assert.ok(!getFriendlyReportErrorMessage({ code: '23514', message: 'chk_quantity_pos' }).includes('chk_'));
assert.ok(!getFriendlyReportErrorMessage({ code: '42501', message: 'new row violates row-level security' }).includes('violates'));

// Empty DB tables (no categories, no products, no areas).
const emptyDbClient = {
  from: () => {
    const chain = {
      select: () => chain,
      eq: () => chain,
      in: () => chain,
      order: async () => ({ data: [], error: null }),
      maybeSingle: async () => ({ data: null, error: null }),
    };
    return chain;
  },
};
const emptyHome = await fetchHomePriceData(emptyDbClient, { areaName: 'Johar Town' });
assert.equal(emptyHome.ok, false);
assert.equal(emptyHome.errorMessage, 'No areas are available right now. Please try again.');

const noCatProdHome = await fetchHomePriceData(
  {
    from: (table) => {
      const chain = {
        select: () => chain,
        eq: () => chain,
        in: () => chain,
        order: async () => ({
          data: table === 'areas' ? [{ id: 'a1', slug: 'johar-town', name: 'Johar Town' }] : [],
          error: null,
        }),
      };
      return chain;
    },
  },
  { areaName: 'Johar Town', featuredProductNames: ['White Sugar (Cheeni)'] }
);
assert.equal(noCatProdHome.ok, true);
assert.deepEqual(noCatProdHome.categories, []);
assert.deepEqual(noCatProdHome.featuredSummaries, []);

// Punctuation-only / missing area and product parameters.
const punctArea = await resolveAreaRecord(emptyDbClient, '!!!');
assert.ok(punctArea.error && punctArea.errorMessage === 'Please select a neighbourhood area.');
const punctProd = await resolveProductRecord(emptyDbClient, { name: '???' });
assert.ok(punctProd.error && punctProd.errorMessage === 'Please select a grocery item.');
const badItemParam = await fetchItemPriceData(emptyDbClient, { areaName: 'Johar Town', productIdentifier: '!!!' });
assert.equal(badItemParam.ok, false);
const badAreaParam = await fetchItemPriceData(emptyDbClient, { areaName: '', productIdentifier: 'White Sugar (Cheeni)' });
assert.equal(badAreaParam.ok, false);

// Shop creation failure during submission returns Report not sent cleanly.
const shopInsertFailClient = {
  auth: workflowClient.auth,
  from: (table) => {
    const chain = {
      select: () => chain,
      eq: () => chain,
      maybeSingle: async () => {
        if (table === 'areas') return { data: { id: 'a-jt', slug: 'johar-town', name: 'Johar Town' }, error: null };
        if (table === 'products') return { data: { id: 'p-sugar', slug: 'white-sugar-cheeni', name: 'White Sugar (Cheeni)', unit: '1 kg', comparison_unit: 'kg' }, error: null };
        return { data: null, error: null };
      },
      insert: () => ({
        select: () => ({
          single: async () => ({ data: null, error: { code: '42501', message: 'rls blocked shop insert' } }),
        }),
      }),
    };
    return chain;
  },
};
const shopFailSubmit = await submitPriceReport(shopInsertFailClient, {
  areaName: 'Johar Town',
  product: sugarCatalogProduct,
  selectedShop: 'Other Shop',
  newShopName: 'Blocked Shop',
  quantity: '1 kg',
  price: '175',
});
assert.equal(shopFailSubmit.ok, false);
assert.equal(shopFailSubmit.title, 'Report not sent');
assert.ok(!shopFailSubmit.error.includes('rls blocked'));

// All Areas aggregation: combines approved reports across neighbourhoods,
// preserves median/recency/outlier rules, keeps distinct same-name shops
// separate across areas, attaches actual areaName, and sorts cheapest first.
const allAreasMockAreas = [
  { id: 'a-jt', slug: 'johar-town', name: 'Johar Town' },
  { id: 'a-mt', slug: 'model-town', name: 'Model Town' },
  { id: 'a-gl', slug: 'gulberg', name: 'Gulberg' },
];
const allAreasMockReports = [
  { id: 'aa1', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-jt-1', quantity: 1, quantity_unit: 'kg', original_price: 170, normalized_price: 170, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), areas: { id: 'a-jt', name: 'Johar Town' }, shops: { id: 's-jt-1', area_id: 'a-jt', name: 'Fresh Mart' } },
  { id: 'aa2', product_id: 'p-sugar', area_id: 'a-mt', shop_id: 's-mt-1', quantity: 1, quantity_unit: 'kg', original_price: 165, normalized_price: 165, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), areas: { id: 'a-mt', name: 'Model Town' }, shops: { id: 's-mt-1', area_id: 'a-mt', name: 'Fresh Mart' } },
  { id: 'aa3', product_id: 'p-sugar', area_id: 'a-gl', shop_id: 's-gl-1', quantity: 1, quantity_unit: 'kg', original_price: 175, normalized_price: 175, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(2), areas: { id: 'a-gl', name: 'Gulberg' }, shops: { id: 's-gl-1', area_id: 'a-gl', name: 'Liberty Store' } },
  { id: 'aa4', product_id: 'p-sugar', area_id: 'a-gl', shop_id: 's-gl-1', quantity: 1, quantity_unit: 'kg', original_price: 1900, normalized_price: 1900, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), areas: { id: 'a-gl', name: 'Gulberg' }, shops: { id: 's-gl-1', area_id: 'a-gl', name: 'Liberty Store' } },
  { id: 'aa5', product_id: 'p-sugar', area_id: 'a-mt', shop_id: 's-mt-2', quantity: 1, quantity_unit: 'kg', original_price: 120, normalized_price: 120, comparison_unit: 'kg', is_approved: false, created_at: daysAgo(1), areas: { id: 'a-mt', name: 'Model Town' }, shops: { id: 's-mt-2', area_id: 'a-mt', name: 'Unapproved Shop' } },
  // Cross-area mismatch must still be dropped.
  { id: 'aa6', product_id: 'p-sugar', area_id: 'a-jt', shop_id: 's-bad', quantity: 1, quantity_unit: 'kg', original_price: 110, normalized_price: 110, comparison_unit: 'kg', is_approved: true, created_at: daysAgo(1), areas: { id: 'a-jt', name: 'Johar Town' }, shops: { id: 's-bad', area_id: 'a-mt', name: 'Bad Area Shop' } },
];
const allAreasClient = {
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
    const getData = () => {
      if (table === 'categories') return apply(mockCategories);
      if (table === 'areas') return apply(allAreasMockAreas);
      if (table === 'products') return apply(mockProducts);
      if (table === 'price_reports') return apply(allAreasMockReports);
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
      order: async () => ({ data: getData(), error: null }),
      maybeSingle: async () => ({ data: getData()[0] || null, error: null }),
    };
    return chain;
  },
};

const allAreasHome = await fetchHomePriceData(allAreasClient, {
  areaName: 'All Areas',
  featuredProductNames: ['White Sugar (Cheeni)'],
  now: fixedNow,
});
assert.equal(allAreasHome.ok, true);
assert.equal(allAreasHome.isAllAreas, true);
assert.equal(allAreasHome.area.id, null);
assert.equal(allAreasHome.area.name, 'All Areas');
assert.equal(allAreasHome.featuredSummaries[0].summary.hasEnoughReports, true);
assert.equal(allAreasHome.featuredSummaries[0].summary.excludedOutlierCount, 1);
assert.equal(allAreasHome.featuredSummaries[0].summary.usualPrice, 170);

const allAreasItem = await fetchItemPriceData(allAreasClient, {
  areaName: 'All Areas',
  productIdentifier: 'White Sugar (Cheeni)',
  now: fixedNow,
});
assert.equal(allAreasItem.ok, true);
assert.equal(allAreasItem.isAllAreas, true);
assert.equal(allAreasItem.summary.usualPrice, 170);
assert.deepEqual(
  allAreasItem.summary.shops.map((s) => ({
    name: s.name,
    areaName: s.areaName,
    price: s.price,
  })),
  [
    { name: 'Fresh Mart', areaName: 'Model Town', price: 165 },
    { name: 'Fresh Mart', areaName: 'Johar Town', price: 170 },
    { name: 'Liberty Store', areaName: 'Gulberg', price: 175 },
  ]
);

// Individual area remains strictly isolated after querying All Areas.
const singleAreaAfterAll = await fetchItemPriceData(allAreasClient, {
  areaName: 'Johar Town',
  productIdentifier: 'White Sugar (Cheeni)',
  now: fixedNow,
});
assert.equal(singleAreaAfterAll.ok, true);
assert.equal(singleAreaAfterAll.isAllAreas, false);
assert.equal(singleAreaAfterAll.summary.hasEnoughReports, false);
assert.deepEqual(
  singleAreaAfterAll.summary.shops.map((s) => ({ name: s.name, price: s.price })),
  [{ name: 'Fresh Mart', price: 170 }]
);

console.log('ALL_CALCULATION_CHECKS_PASSED');
console.log('Johar Town Atta:', {
  usualPrice: attaSummary.usualPrice,
  validReportCount: attaSummary.validReportCount,
  excludedOutlierCount: attaSummary.excludedOutlierCount,
  shops: attaSummary.shops.map((s) => `${s.name}: Rs.${s.price} (${s.recentReports} recent, flagged=${s.isAboveUsualPrice})`),
});
console.log('Johar Town Sugar:', {
  usualPrice: sugarSummary.usualPrice,
  validReportCount: sugarSummary.validReportCount,
  excludedOutlierCount: sugarSummary.excludedOutlierCount,
  shops: sugarSummary.shops.map((s) => `${s.name}: Rs.${s.price} (${s.recentReports} recent, flagged=${s.isAboveUsualPrice})`),
});
console.log('Johar Town Oil:', {
  usualPrice: oilSummary.usualPrice,
  validReportCount: oilSummary.validReportCount,
  excludedOutlierCount: oilSummary.excludedOutlierCount,
  shops: oilSummary.shops.map((s) => `${s.name}: Rs.${s.price} (${s.recentReports} recent, flagged=${s.isAboveUsualPrice})`),
});
