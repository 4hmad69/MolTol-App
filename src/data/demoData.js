import { getAreaByName, getProductByName } from './catalog.js';
import { DATA_SOURCE_DEMO, createPriceReport, createShop } from './models.js';

export const IS_DEMO_DATA = true;
export const DATA_SOURCE = DATA_SOURCE_DEMO;
export const DEMO_DATA_NOTICE =
  'Starter demo data for testing only. Prices shown here are not live market prices.';

const rawShopsByArea = {
  'Johar Town': [
    'Al Madina Store',
    'Local Grocery Store',
    'Fresh Mart',
    'City General Store',
    'Rehman Kiryana Store',
  ],
  'Model Town': [
    'Model Town Mart',
    'Bismillah General Store',
    'Green Valley Grocers',
  ],
  'Garden Town': [
    'Garden Cash & Carry',
    'Hafiz Kiryana',
    'Daily Needs Mart',
  ],
  Gulberg: [
    'Liberty Fresh Mart',
    'Metro Mart Express',
    'Gulberg Provision Store',
  ],
  'Faisal Town': [
    'Faisal General Store',
    'Madni Super Store',
    'Pak Kiryana Store',
  ],
  Township: [
    'Township Bazaar Store',
    'Saeed Kiryana',
    'Al-Noor Mart',
  ],
  'Wapda Town': [
    'Wapda Cash & Carry',
    'Punjab General Store',
    'Family Mart',
  ],
};

export const demoShops = Object.entries(rawShopsByArea).flatMap(
  ([areaName, shopNames]) => {
    const area = getAreaByName(areaName);
    if (!area) {
      return [];
    }
    return shopNames.map((name) =>
      createShop({
        areaId: area.id,
        name,
        isDemo: true,
      })
    );
  }
);

const shopLookup = new Map(
  demoShops.map((shop) => [`${shop.areaId}:${shop.name.toLowerCase()}`, shop])
);

const rawReportSpecs = [
  ['Johar Town', 'Atta Chakki (Wheat Flour)', 'Al Madina Store', 10, 'kg', 1550, 1],
  ['Johar Town', 'Atta Chakki (Wheat Flour)', 'Al Madina Store', 10, 'kg', 1580, 4],
  ['Johar Town', 'Atta Chakki (Wheat Flour)', 'Al Madina Store', 5, 'kg', 780, 9],
  ['Johar Town', 'Atta Chakki (Wheat Flour)', 'Al Madina Store', 1, 'kg', 1600, 3],
  ['Johar Town', 'Atta Chakki (Wheat Flour)', 'Local Grocery Store', 10, 'kg', 1600, 2],
  ['Johar Town', 'Atta Chakki (Wheat Flour)', 'Local Grocery Store', 5, 'kg', 800, 6],
  ['Johar Town', 'Atta Chakki (Wheat Flour)', 'Local Grocery Store', 10, 'kg', 1620, 11],
  ['Johar Town', 'Atta Chakki (Wheat Flour)', 'Local Grocery Store', 10, 'kg', 1400, 45],
  ['Johar Town', 'Atta Chakki (Wheat Flour)', 'Fresh Mart', 10, 'kg', 1650, 1],
  ['Johar Town', 'Atta Chakki (Wheat Flour)', 'Fresh Mart', 10, 'kg', 1640, 5],
  ['Johar Town', 'Atta Chakki (Wheat Flour)', 'Fresh Mart', 10, 'kg', 1630, 12],
  ['Johar Town', 'Atta Chakki (Wheat Flour)', 'City General Store', 10, 'kg', 1920, 1],
  ['Johar Town', 'Atta Chakki (Wheat Flour)', 'City General Store', 10, 'kg', 1900, 4],
  ['Johar Town', 'Atta Chakki (Wheat Flour)', 'City General Store', 5, 'kg', 940, 8],

  ['Johar Town', 'White Sugar (Cheeni)', 'Al Madina Store', 1, 'kg', 170, 1],
  ['Johar Town', 'White Sugar (Cheeni)', 'Al Madina Store', 2, 'kg', 344, 6],
  ['Johar Town', 'White Sugar (Cheeni)', 'Local Grocery Store', 1, 'kg', 175, 2],
  ['Johar Town', 'White Sugar (Cheeni)', 'Local Grocery Store', 500, 'g', 88, 7],
  ['Johar Town', 'White Sugar (Cheeni)', 'Local Grocery Store', 1, 'kg', 15, 3],
  ['Johar Town', 'White Sugar (Cheeni)', 'City General Store', 1, 'kg', 180, 3],
  ['Johar Town', 'White Sugar (Cheeni)', 'Fresh Mart', 1, 'kg', 210, 1],
  ['Johar Town', 'White Sugar (Cheeni)', 'Fresh Mart', 1, 'kg', 208, 4],

  ['Johar Town', 'Habib Cooking Oil', 'Local Grocery Store', 1, 'litre', 525, 1],
  ['Johar Town', 'Habib Cooking Oil', 'Local Grocery Store', 1, 'litre', 530, 5],
  ['Johar Town', 'Habib Cooking Oil', 'Local Grocery Store', 500, 'ml', 265, 10],
  ['Johar Town', 'Habib Cooking Oil', 'Fresh Mart', 1, 'litre', 540, 2],
  ['Johar Town', 'Habib Cooking Oil', 'Fresh Mart', 1, 'litre', 540, 6],
  ['Johar Town', 'Habib Cooking Oil', 'Fresh Mart', 1, 'litre', 545, 9],
  ['Johar Town', 'Habib Cooking Oil', 'Al Madina Store', 1, 'litre', 635, 1],
  ['Johar Town', 'Habib Cooking Oil', 'Al Madina Store', 1, 'litre', 630, 4],
  ['Johar Town', 'Habib Cooking Oil', 'Al Madina Store', 1, 'litre', 628, 8],

  ['Johar Town', 'Chicken (Broiler, with skin)', 'Rehman Kiryana Store', 1, 'kg', 590, 1],
  ['Johar Town', 'Chicken (Broiler, with skin)', 'Al Madina Store', 1, 'kg', 600, 2],
  ['Johar Town', 'Chicken (Broiler, with skin)', 'Fresh Mart', 1, 'kg', 615, 3],
  ['Johar Town', 'Chicken (Broiler, with skin)', 'City General Store', 1, 'kg', 625, 1],
  ['Johar Town', 'Chicken (Broiler, with skin)', 'City General Store', 1, 'kg', 620, 6],

  ['Johar Town', 'Aloo (Potato)', 'Rehman Kiryana Store', 1, 'kg', 70, 1],
  ['Johar Town', 'Aloo (Potato)', 'Local Grocery Store', 2, 'kg', 150, 2],
  ['Johar Town', 'Aloo (Potato)', 'Fresh Mart', 1, 'kg', 80, 4],
  ['Johar Town', 'Aloo (Potato)', 'City General Store', 1, 'kg', 85, 7],

  ['Johar Town', 'Pyaz (Onion)', 'Rehman Kiryana Store', 1, 'kg', 120, 1],
  ['Johar Town', 'Pyaz (Onion)', 'Local Grocery Store', 1, 'kg', 130, 2],
  ['Johar Town', 'Pyaz (Onion)', 'Fresh Mart', 1, 'kg', 135, 5],
  ['Johar Town', 'Pyaz (Onion)', 'Al Madina Store', 1, 'kg', 128, 8],

  ['Johar Town', 'Tamatar (Tomato)', 'Local Grocery Store', 1, 'kg', 110, 1],
  ['Johar Town', 'Tamatar (Tomato)', 'Rehman Kiryana Store', 500, 'g', 58, 2],
  ['Johar Town', 'Tamatar (Tomato)', 'Fresh Mart', 1, 'kg', 120, 3],
  ['Johar Town', 'Tamatar (Tomato)', 'City General Store', 1, 'kg', 125, 6],

  ['Johar Town', 'Super Kernel Basmati Rice', 'Al Madina Store', 1, 'kg', 310, 2],
  ['Johar Town', 'Super Kernel Basmati Rice', 'Local Grocery Store', 1, 'kg', 320, 4],
  ['Johar Town', 'Super Kernel Basmati Rice', 'Fresh Mart', 1, 'kg', 330, 6],
  ['Johar Town', 'Super Kernel Basmati Rice', 'City General Store', 1, 'kg', 340, 1],

  ['Johar Town', 'Fresh Milk (Doodh)', 'Local Grocery Store', 1, 'litre', 225, 1],
  ['Johar Town', 'Fresh Milk (Doodh)', 'Fresh Mart', 1, 'litre', 235, 3],

  ['Johar Town', 'Eggs (Farm)', 'Al Madina Store', 1, 'dozen', 340, 2],

  ['Model Town', 'Atta Chakki (Wheat Flour)', 'Model Town Mart', 10, 'kg', 1620, 1],
  ['Model Town', 'Atta Chakki (Wheat Flour)', 'Bismillah General Store', 10, 'kg', 1600, 3],
  ['Model Town', 'Atta Chakki (Wheat Flour)', 'Green Valley Grocers', 10, 'kg', 1650, 5],
  ['Model Town', 'White Sugar (Cheeni)', 'Model Town Mart', 1, 'kg', 176, 1],
  ['Model Town', 'White Sugar (Cheeni)', 'Bismillah General Store', 1, 'kg', 172, 4],
  ['Model Town', 'White Sugar (Cheeni)', 'Green Valley Grocers', 1, 'kg', 180, 6],

  ['Garden Town', 'Atta Chakki (Wheat Flour)', 'Garden Cash & Carry', 10, 'kg', 1580, 2],
  ['Garden Town', 'Atta Chakki (Wheat Flour)', 'Hafiz Kiryana', 10, 'kg', 1600, 4],
  ['Garden Town', 'Atta Chakki (Wheat Flour)', 'Daily Needs Mart', 10, 'kg', 1630, 7],
  ['Garden Town', 'White Sugar (Cheeni)', 'Garden Cash & Carry', 1, 'kg', 178, 1],
  ['Garden Town', 'White Sugar (Cheeni)', 'Hafiz Kiryana', 1, 'kg', 174, 3],
  ['Garden Town', 'White Sugar (Cheeni)', 'Daily Needs Mart', 1, 'kg', 182, 5],

  ['Gulberg', 'Atta Chakki (Wheat Flour)', 'Liberty Fresh Mart', 10, 'kg', 1680, 1],
  ['Gulberg', 'Atta Chakki (Wheat Flour)', 'Metro Mart Express', 10, 'kg', 1700, 3],
  ['Gulberg', 'Atta Chakki (Wheat Flour)', 'Gulberg Provision Store', 10, 'kg', 1720, 5],
  ['Gulberg', 'Habib Cooking Oil', 'Liberty Fresh Mart', 1, 'litre', 548, 1],
  ['Gulberg', 'Habib Cooking Oil', 'Metro Mart Express', 1, 'litre', 555, 2],
  ['Gulberg', 'Habib Cooking Oil', 'Gulberg Provision Store', 1, 'litre', 560, 4],

  ['Faisal Town', 'Habib Cooking Oil', 'Faisal General Store', 1, 'litre', 538, 1],
  ['Faisal Town', 'Habib Cooking Oil', 'Madni Super Store', 1, 'litre', 545, 3],
  ['Faisal Town', 'Habib Cooking Oil', 'Pak Kiryana Store', 1, 'litre', 550, 6],

  ['Township', 'Aloo (Potato)', 'Township Bazaar Store', 1, 'kg', 68, 1],
  ['Township', 'Aloo (Potato)', 'Saeed Kiryana', 1, 'kg', 72, 2],
  ['Township', 'Aloo (Potato)', 'Al-Noor Mart', 1, 'kg', 75, 4],

  ['Wapda Town', 'Pyaz (Onion)', 'Wapda Cash & Carry', 1, 'kg', 118, 1],
  ['Wapda Town', 'Pyaz (Onion)', 'Punjab General Store', 1, 'kg', 124, 3],
  ['Wapda Town', 'Pyaz (Onion)', 'Family Mart', 1, 'kg', 126, 5],
];

function computeNormalizedPrice(quantity, quantityUnit, originalPrice) {
  if (quantityUnit === 'g' || quantityUnit === 'ml') {
    return originalPrice / (quantity / 1000);
  }
  return originalPrice / quantity;
}

export function buildDemoReports(referenceDate = new Date()) {
  const baseTime = referenceDate.getTime();
  const dayMs = 24 * 60 * 60 * 1000;

  return rawReportSpecs
    .map(
      (
        [areaName, productName, shopName, quantity, quantityUnit, originalPrice, daysAgo],
        index
      ) => {
        const area = getAreaByName(areaName);
        const product = getProductByName(productName);
        if (!area || !product) {
          return null;
        }
        const shop = shopLookup.get(`${area.id}:${shopName.toLowerCase()}`);
        if (!shop) {
          return null;
        }
        const normalizedPrice = Number(
          computeNormalizedPrice(quantity, quantityUnit, originalPrice).toFixed(2)
        );
        return createPriceReport({
          id: `demo-report-${index + 1}`,
          productId: product.id,
          areaId: area.id,
          shopId: shop.id,
          shopName: shop.name,
          submittedBy: 'demo-user',
          quantity,
          quantityUnit,
          originalPrice,
          normalizedPrice,
          comparisonUnit: product.comparisonUnit,
          createdAt: new Date(baseTime - daysAgo * dayMs).toISOString(),
          isDemo: true,
        });
      }
    )
    .filter(Boolean);
}

export const demoReports = buildDemoReports();

export function getShopsForArea(areaIdentifier) {
  const area = getAreaByName(areaIdentifier);
  if (!area) {
    return [];
  }
  return demoShops.filter((shop) => shop.areaId === area.id);
}

export function getDemoReportsForArea(areaIdentifier, reports = demoReports) {
  const area = getAreaByName(areaIdentifier);
  if (!area) {
    return [];
  }
  return reports.filter((report) => report.areaId === area.id);
}

export function getDemoReportsForProduct(
  areaIdentifier,
  productIdentifier,
  reports = demoReports
) {
  const area = getAreaByName(areaIdentifier);
  const product = getProductByName(productIdentifier);
  if (!area || !product) {
    return [];
  }
  return reports.filter(
    (report) => report.areaId === area.id && report.productId === product.id
  );
}
