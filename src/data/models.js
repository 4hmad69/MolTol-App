export const MIN_REPORTS_FOR_USUAL_PRICE = 3;
export const MIN_SHOP_REPORTS_FOR_FLAG = 3;
export const ABOVE_USUAL_THRESHOLD_RATIO = 1.15;
export const RECENT_DAYS_WINDOW = 14;
export const OUTLIER_IQR_MULTIPLIER = 1.5;
export const DATA_SOURCE_DEMO = 'demo';
export const DEFAULT_AREA_NAME = 'Johar Town';
export const ALL_AREAS_ID = 'all-areas';
export const ALL_AREAS_NAME = 'All Areas';
export const ALL_AREAS_DESCRIPTION =
  'View grocery prices across all neighbourhoods.';

export function slugify(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function isAllAreasSelection(value) {
  if (value && typeof value === 'object') {
    if (value.isAllAreas === true) {
      return true;
    }
    return isAllAreasSelection(value.slug || value.name || '');
  }
  const normalized = slugify(value);
  return normalized === ALL_AREAS_ID || normalized === 'all';
}

export function createAllAreasSelection() {
  return {
    id: null,
    slug: ALL_AREAS_ID,
    name: ALL_AREAS_NAME,
    description: ALL_AREAS_DESCRIPTION,
    isAllAreas: true,
  };
}

export function getSingleParam(value, fallback = '') {
  if (Array.isArray(value)) {
    return typeof value[0] === 'string' ? value[0] : fallback;
  }
  return typeof value === 'string' ? value : fallback;
}

export function getComparisonUnitFromProductUnit(unit) {
  const normalized = String(unit ?? '').trim().toLowerCase();

  if (/\b(kg|kgs|kilograms?|g|grams?)\b/.test(normalized)) {
    return 'kg';
  }
  if (/\b(l|ltr|ltrs|litres?|liters?|ml|millilitres?|milliliters?)\b/.test(normalized)) {
    return 'litre';
  }
  if (normalized.includes('dozen')) {
    return 'dozen';
  }
  if (normalized.includes('pack')) {
    return 'pack';
  }
  if (normalized.includes('bar')) {
    return 'bar';
  }
  if (normalized.includes('large')) {
    return 'large';
  }

  return normalized || 'unit';
}

export function createCategory({ id, name, description, icon, defaultProductName }) {
  const categoryId = id || slugify(name);
  return {
    id: categoryId,
    name,
    description: description || '',
    icon: icon || 'basket-outline',
    defaultProductId: defaultProductName ? slugify(defaultProductName) : null,
  };
}

export function createArea({ id, name }) {
  return {
    id: id || slugify(name),
    name,
  };
}

export function createProduct({ id, name, categoryId, unit, comparisonUnit }) {
  return {
    id: id || slugify(name),
    name,
    categoryId,
    unit,
    comparisonUnit: comparisonUnit || getComparisonUnitFromProductUnit(unit),
  };
}

export function createShop({ id, areaId, name, isDemo = false }) {
  return {
    id: id || `${areaId}-${slugify(name)}`,
    areaId,
    name: String(name ?? '').trim(),
    isDemo: Boolean(isDemo),
  };
}

export function createPriceReport({
  id,
  productId,
  areaId,
  shopId,
  shopName,
  submittedBy = null,
  quantity,
  quantityUnit,
  originalPrice,
  normalizedPrice,
  comparisonUnit,
  createdAt,
  isDemo = false,
}) {
  return {
    id,
    productId,
    areaId,
    shopId,
    shopName,
    submittedBy,
    quantity,
    quantityUnit,
    originalPrice,
    normalizedPrice,
    comparisonUnit,
    createdAt,
    isDemo: Boolean(isDemo),
  };
}
