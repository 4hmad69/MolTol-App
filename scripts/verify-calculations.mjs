import assert from 'node:assert/strict';

import { buildDemoReports, getAreaByName, getProductByName } from '../src/data/index.js';
import {
  fetchAreaReports,
  fetchHomePriceData,
  fetchItemPriceData,
  mapDbReportToCalculationReport,
} from '../src/lib/priceQueries.js';
import {
  calculateMedian,
  calculateUsualPrice,
  calculateWeightedMedian,
  compareShopsForProduct,
  excludeExtremePrices,
  formatCurrency,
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

assert.equal(calculateMedian([10, 30, 20]), 20);
assert.equal(calculateMedian([10, 20, 30, 40]), 25);

assert.equal(
  calculateWeightedMedian([
    { value: 100, weight: 1 },
    { value: 200, weight: 3 },
  ]),
  200
);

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
