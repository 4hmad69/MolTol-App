import assert from 'node:assert/strict';

import { buildDemoReports, getAreaByName, getProductByName } from '../src/data/index.js';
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
