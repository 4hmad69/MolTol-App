import { getComparisonUnitFromProductUnit } from '../data/models.js';

const UNIT_DEFINITIONS = [
  {
    aliases: ['kg', 'kgs', 'kilogram', 'kilograms'],
    canonicalUnit: 'kg',
    comparisonUnit: 'kg',
    family: 'weight',
    factorToComparison: 1,
  },
  {
    aliases: ['g', 'gm', 'gms', 'gram', 'grams'],
    canonicalUnit: 'g',
    comparisonUnit: 'kg',
    family: 'weight',
    factorToComparison: 0.001,
  },
  {
    aliases: ['l', 'ltr', 'ltrs', 'litre', 'litres', 'liter', 'liters'],
    canonicalUnit: 'litre',
    comparisonUnit: 'litre',
    family: 'volume',
    factorToComparison: 1,
  },
  {
    aliases: ['ml', 'millilitre', 'millilitres', 'milliliter', 'milliliters'],
    canonicalUnit: 'ml',
    comparisonUnit: 'litre',
    family: 'volume',
    factorToComparison: 0.001,
  },
  {
    aliases: ['dozen', 'dozens'],
    canonicalUnit: 'dozen',
    comparisonUnit: 'dozen',
    family: 'dozen',
    factorToComparison: 1,
  },
  {
    aliases: ['pack', 'packs'],
    canonicalUnit: 'pack',
    comparisonUnit: 'pack',
    family: 'pack',
    factorToComparison: 1,
  },
  {
    aliases: ['bar', 'bars'],
    canonicalUnit: 'bar',
    comparisonUnit: 'bar',
    family: 'bar',
    factorToComparison: 1,
  },
  {
    aliases: ['large'],
    canonicalUnit: 'large',
    comparisonUnit: 'large',
    family: 'large',
    factorToComparison: 1,
  },
];

const unitByAlias = new Map();
for (const def of UNIT_DEFINITIONS) {
  for (const alias of def.aliases) {
    unitByAlias.set(alias, def);
  }
}

const DISCRETE_UNITS = new Set(['dozen', 'pack', 'bar', 'large']);
const DECIMAL_NUMBER_PATTERN = /^\d+(\.\d+)?$/;
const QUANTITY_PATTERN = /^(\d+(?:\.\d+)?)\s*([a-zA-Z]+)$/;

export function parsePositiveNumber(input) {
  if (typeof input === 'number') {
    return Number.isFinite(input) && input > 0 ? input : null;
  }

  if (typeof input !== 'string') {
    return null;
  }

  const cleaned = input.trim().replace(/,/g, '');
  if (!cleaned || !DECIMAL_NUMBER_PATTERN.test(cleaned)) {
    return null;
  }

  const value = Number(cleaned);
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function getUnitDefinition(rawUnit) {
  const key = String(rawUnit ?? '').trim().toLowerCase();
  return unitByAlias.get(key) || null;
}

export function parseQuantity(input) {
  if (typeof input !== 'string') {
    return null;
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  const bareUnit = getUnitDefinition(trimmed);
  if (bareUnit && DISCRETE_UNITS.has(bareUnit.canonicalUnit)) {
    return {
      amount: 1,
      unit: bareUnit.canonicalUnit,
      normalizedQuantity: bareUnit.factorToComparison,
      comparisonUnit: bareUnit.comparisonUnit,
      family: bareUnit.family,
    };
  }

  const match = trimmed.match(QUANTITY_PATTERN);
  if (!match) {
    return null;
  }

  const amount = parsePositiveNumber(match[1]);
  const unitDef = getUnitDefinition(match[2]);

  if (!amount || !unitDef) {
    return null;
  }

  const normalizedQuantity = amount * unitDef.factorToComparison;
  if (!Number.isFinite(normalizedQuantity) || normalizedQuantity <= 0) {
    return null;
  }

  return {
    amount,
    unit: unitDef.canonicalUnit,
    normalizedQuantity,
    comparisonUnit: unitDef.comparisonUnit,
    family: unitDef.family,
  };
}

export function normalizePrice(priceInput, quantityInput, expectedProductUnit) {
  const originalPrice = parsePositiveNumber(priceInput);
  if (!originalPrice) {
    return {
      ok: false,
      error: 'Please enter a valid price greater than zero.',
      field: 'price',
    };
  }

  const parsedQuantity = parseQuantity(quantityInput);
  if (!parsedQuantity) {
    return {
      ok: false,
      error:
        'Enter quantity in a supported format, such as 1 kg, 500 g, 1 litre, 500 ml, dozen, or pack.',
      field: 'quantity',
    };
  }

  if (expectedProductUnit) {
    const expectedComparisonUnit =
      getComparisonUnitFromProductUnit(expectedProductUnit);
    const expectedDef = getUnitDefinition(expectedComparisonUnit);
    if (expectedDef && parsedQuantity.family !== expectedDef.family) {
      return {
        ok: false,
        error: `Please enter quantity in ${expectedDef.comparisonUnit} units for this item.`,
        field: 'quantity',
      };
    }
  }

  const rawNormalizedPrice = originalPrice / parsedQuantity.normalizedQuantity;
  if (!Number.isFinite(rawNormalizedPrice) || rawNormalizedPrice <= 0) {
    return {
      ok: false,
      error: 'Could not calculate a valid unit price from these values.',
      field: 'price',
    };
  }

  const normalizedPrice = Math.round(rawNormalizedPrice * 100) / 100;

  return {
    ok: true,
    originalPrice,
    quantity: parsedQuantity.amount,
    quantityUnit: parsedQuantity.unit,
    normalizedQuantity: parsedQuantity.normalizedQuantity,
    comparisonUnit: parsedQuantity.comparisonUnit,
    normalizedPrice,
  };
}

export function formatCurrency(amount, options = {}) {
  const value = Number(amount);
  if (!Number.isFinite(value)) {
    return 'Rs. 0';
  }
  const maximumFractionDigits =
    options.maximumFractionDigits !== undefined
      ? options.maximumFractionDigits
      : value % 1 === 0
        ? 0
        : 2;

  return `Rs. ${value.toLocaleString('en-PK', {
    minimumFractionDigits: 0,
    maximumFractionDigits,
  })}`;
}

export function validatePriceReportInput({
  product,
  area,
  selectedShop,
  newShopName,
  quantity,
  price,
}) {
  if (!area || !String(area).trim()) {
    return {
      valid: false,
      title: 'Missing Information',
      error: 'Please select a neighbourhood area.',
      field: 'area',
    };
  }

  if (!product || !product.name) {
    return {
      valid: false,
      title: 'Missing Information',
      error: 'Please select a grocery item.',
      field: 'item',
    };
  }

  const isOtherShop = selectedShop === 'Other Shop';
  const shopName = isOtherShop
    ? String(newShopName ?? '').trim()
    : String(selectedShop ?? '').trim();

  if (!selectedShop) {
    return {
      valid: false,
      title: 'Missing Information',
      error: 'Please select a shop.',
      field: 'shop',
    };
  }

  if (isOtherShop && !shopName) {
    return {
      valid: false,
      title: 'Missing Information',
      error: 'Please enter the shop name.',
      field: 'shop',
    };
  }

  if (!String(quantity ?? '').trim()) {
    return {
      valid: false,
      title: 'Missing Information',
      error: 'Please enter the quantity.',
      field: 'quantity',
    };
  }

  const normalized = normalizePrice(price, quantity, product.unit);
  if (!normalized.ok) {
    return {
      valid: false,
      title: normalized.field === 'price' ? 'Invalid Price' : 'Invalid Quantity',
      error: normalized.error,
      field: normalized.field,
    };
  }

  return {
    valid: true,
    shopName,
    isNewShop: isOtherShop,
    normalized,
  };
}
