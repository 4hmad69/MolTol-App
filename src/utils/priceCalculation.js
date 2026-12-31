import {
  ABOVE_USUAL_THRESHOLD_RATIO,
  MIN_REPORTS_FOR_USUAL_PRICE,
  MIN_SHOP_REPORTS_FOR_FLAG,
  OUTLIER_IQR_MULTIPLIER,
  RECENT_DAYS_WINDOW,
} from '../data/models.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MEDIAN_RATIO_LOW = 0.5;
const MEDIAN_RATIO_HIGH = 1.8;

function roundCurrency(value) {
  return Math.round(value * 100) / 100;
}

function getTimestamp(value) {
  if (value instanceof Date) {
    return value.getTime();
  }
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : NaN;
}

export function getAgeInDays(createdAt, now = new Date()) {
  const createdTime = getTimestamp(createdAt);
  const nowTime = getTimestamp(now);
  if (!Number.isFinite(createdTime) || !Number.isFinite(nowTime)) {
    return Infinity;
  }
  return Math.max(0, (nowTime - createdTime) / MS_PER_DAY);
}

/**
 * Deterministic recency weighting for usual-price calculation:
 * - 0 to 7 days old: weight 3
 * - 8 to 14 days old: weight 2
 * - 15 to 30 days old: weight 1
 * - Older than 30 days: weight 0.5
 */
export function getRecencyWeight(createdAt, now = new Date()) {
  const ageDays = getAgeInDays(createdAt, now);
  if (!Number.isFinite(ageDays)) {
    return 0;
  }
  if (ageDays <= 7) {
    return 3;
  }
  if (ageDays <= 14) {
    return 2;
  }
  if (ageDays <= 30) {
    return 1;
  }
  return 0.5;
}

export function isRecentReport(
  createdAt,
  now = new Date(),
  recentDays = RECENT_DAYS_WINDOW
) {
  const ageDays = getAgeInDays(createdAt, now);
  return Number.isFinite(ageDays) && ageDays <= recentDays;
}

export function calculateMedian(values) {
  if (!Array.isArray(values) || values.length === 0) {
    return null;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid];
  }
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

export function calculateQuantile(sortedValues, q) {
  if (!Array.isArray(sortedValues) || sortedValues.length === 0) {
    return null;
  }
  if (sortedValues.length === 1) {
    return sortedValues[0];
  }
  const position = (sortedValues.length - 1) * q;
  const base = Math.floor(position);
  const remainder = position - base;
  const lower = sortedValues[base];
  const upper = sortedValues[base + 1] ?? lower;
  return lower + remainder * (upper - lower);
}

export function filterValidReports(reports, { areaId, productId } = {}) {
  if (!Array.isArray(reports)) {
    return [];
  }

  return reports.filter((report) => {
    if (!report) {
      return false;
    }
    if (report.isApproved === false) {
      return false;
    }
    if (areaId && report.areaId !== areaId) {
      return false;
    }
    if (report.shopAreaId && report.areaId && report.shopAreaId !== report.areaId) {
      return false;
    }
    if (productId && report.productId !== productId) {
      return false;
    }
    const price = Number(report.normalizedPrice);
    if (!Number.isFinite(price) || price <= 0) {
      return false;
    }
    if (!Number.isFinite(getTimestamp(report.createdAt))) {
      return false;
    }
    return true;
  });
}

/**
 * Deterministic extreme-price exclusion:
 * - Fewer than 3 valid reports: keep all (insufficient baseline).
 * - Exactly 3 valid reports: keep values within [0.5 * median, 1.8 * median].
 * - 4 or more valid reports: Tukey IQR fence [Q1 - 1.5 * IQR, Q3 + 1.5 * IQR].
 *   If IQR is 0, fall back to [0.5 * median, 1.8 * median] to still reject obvious typos.
 */
export function excludeExtremePrices(reports) {
  if (!Array.isArray(reports) || reports.length < MIN_REPORTS_FOR_USUAL_PRICE) {
    return {
      kept: Array.isArray(reports) ? [...reports] : [],
      excluded: [],
      bounds: null,
      method: 'none',
    };
  }

  const sortedPrices = reports
    .map((report) => Number(report.normalizedPrice))
    .sort((a, b) => a - b);

  let lowerBound;
  let upperBound;
  let method;

  if (sortedPrices.length >= 4) {
    const q1 = calculateQuantile(sortedPrices, 0.25);
    const q3 = calculateQuantile(sortedPrices, 0.75);
    const iqr = q3 - q1;

    if (iqr > 0) {
      lowerBound = q1 - OUTLIER_IQR_MULTIPLIER * iqr;
      upperBound = q3 + OUTLIER_IQR_MULTIPLIER * iqr;
      method = 'iqr';
    } else {
      const median = calculateMedian(sortedPrices);
      lowerBound = median * MEDIAN_RATIO_LOW;
      upperBound = median * MEDIAN_RATIO_HIGH;
      method = 'median-ratio';
    }
  } else {
    const median = calculateMedian(sortedPrices);
    lowerBound = median * MEDIAN_RATIO_LOW;
    upperBound = median * MEDIAN_RATIO_HIGH;
    method = 'median-ratio';
  }

  const kept = [];
  const excluded = [];

  for (const report of reports) {
    const price = Number(report.normalizedPrice);
    if (price < lowerBound || price > upperBound) {
      excluded.push(report);
    } else {
      kept.push(report);
    }
  }

  return {
    kept,
    excluded,
    bounds: {
      lower: roundCurrency(lowerBound),
      upper: roundCurrency(upperBound),
    },
    method,
  };
}

export function calculateWeightedMedian(weightedItems) {
  if (!Array.isArray(weightedItems) || weightedItems.length === 0) {
    return null;
  }

  const valid = weightedItems
    .filter(
      (item) =>
        Number.isFinite(item.value) &&
        Number.isFinite(item.weight) &&
        item.weight > 0
    )
    .sort((a, b) => a.value - b.value);

  if (valid.length === 0) {
    return null;
  }

  const totalWeight = valid.reduce((sum, item) => sum + item.weight, 0);
  const halfWeight = totalWeight / 2;

  let cumulative = 0;
  for (let i = 0; i < valid.length; i += 1) {
    cumulative += valid[i].weight;
    if (cumulative === halfWeight && i + 1 < valid.length) {
      return (valid[i].value + valid[i + 1].value) / 2;
    }
    if (cumulative >= halfWeight) {
      return valid[i].value;
    }
  }

  return valid[valid.length - 1].value;
}

export function calculateUsualPrice(
  reports,
  { areaId, productId, now = new Date(), minReports = MIN_REPORTS_FOR_USUAL_PRICE } = {}
) {
  const validReports = filterValidReports(reports, { areaId, productId });
  const outlierResult = excludeExtremePrices(validReports);
  const { kept, excluded, bounds, method } = outlierResult;

  if (kept.length < minReports) {
    return {
      usualPrice: null,
      hasEnoughReports: false,
      totalReportCount: validReports.length,
      validReportCount: kept.length,
      excludedOutlierCount: excluded.length,
      outlierMethod: method,
      bounds,
      keptReports: kept,
      excludedReports: excluded,
    };
  }

  const weightedItems = kept.map((report) => ({
    value: Number(report.normalizedPrice),
    weight: getRecencyWeight(report.createdAt, now),
  }));

  const weightedMedian = calculateWeightedMedian(weightedItems);

  return {
    usualPrice: weightedMedian !== null ? roundCurrency(weightedMedian) : null,
    hasEnoughReports: weightedMedian !== null,
    totalReportCount: validReports.length,
    validReportCount: kept.length,
    excludedOutlierCount: excluded.length,
    outlierMethod: method,
    bounds,
    keptReports: kept,
    excludedReports: excluded,
  };
}

export function isShopAboveUsualPrice({
  latestPrice,
  usualPrice,
  hasEnoughReports,
  recentReportCount,
  minShopReports = MIN_SHOP_REPORTS_FOR_FLAG,
  thresholdRatio = ABOVE_USUAL_THRESHOLD_RATIO,
}) {
  if (!hasEnoughReports || !Number.isFinite(usualPrice) || usualPrice <= 0) {
    return false;
  }
  if (!Number.isFinite(latestPrice) || latestPrice <= 0) {
    return false;
  }
  if (!Number.isFinite(recentReportCount) || recentReportCount < minShopReports) {
    return false;
  }
  if (!Number.isFinite(thresholdRatio) || thresholdRatio <= 0) {
    return false;
  }
  return latestPrice - usualPrice * thresholdRatio > 1e-9;
}

export function compareShopsForProduct(
  reports,
  {
    areaId,
    productId,
    usualPrice = null,
    hasEnoughReports = false,
    now = new Date(),
    recentDays = RECENT_DAYS_WINDOW,
  } = {}
) {
  const validReports = filterValidReports(reports, { areaId, productId });
  const shopMap = new Map();

  for (const report of validReports) {
    const normalizedShopName = String(report.shopName || '').trim().toLowerCase();
    const key =
      report.shopId ||
      (normalizedShopName
        ? `${report.areaId || 'area'}:${normalizedShopName}`
        : '');
    if (!key) {
      continue;
    }

    const reportTime = getTimestamp(report.createdAt);
    const isRecent = isRecentReport(report.createdAt, now, recentDays);

    if (!shopMap.has(key)) {
      shopMap.set(key, {
        id: report.shopId || key,
        name: report.shopName || 'Unknown Shop',
        areaId: report.areaId || report.shopAreaId || null,
        areaName: report.areaName || null,
        latestPrice: Number(report.normalizedPrice),
        lastReportedAt: report.createdAt,
        lastReportedTime: reportTime,
        totalReports: 0,
        recentReports: 0,
      });
    }

    const entry = shopMap.get(key);
    entry.totalReports += 1;
    if (isRecent) {
      entry.recentReports += 1;
    }

    if (reportTime > entry.lastReportedTime) {
      entry.latestPrice = Number(report.normalizedPrice);
      entry.lastReportedAt = report.createdAt;
      entry.lastReportedTime = reportTime;
      if (report.shopName) {
        entry.name = report.shopName;
      }
      if (report.areaId || report.shopAreaId) {
        entry.areaId = report.areaId || report.shopAreaId;
      }
      if (report.areaName) {
        entry.areaName = report.areaName;
      }
    }
  }

  return [...shopMap.values()]
    .map((entry) => {
      const price = roundCurrency(entry.latestPrice);
      return {
        id: entry.id,
        name: entry.name,
        areaId: entry.areaId,
        areaName: entry.areaName,
        price,
        lastReportedAt: entry.lastReportedAt,
        totalReports: entry.totalReports,
        reports: entry.recentReports,
        recentReports: entry.recentReports,
        isAboveUsualPrice: isShopAboveUsualPrice({
          latestPrice: price,
          usualPrice,
          hasEnoughReports,
          recentReportCount: entry.recentReports,
        }),
      };
    })
    .sort((a, b) => {
      if (a.price !== b.price) {
        return a.price - b.price;
      }
      const nameCompare = a.name.localeCompare(b.name);
      if (nameCompare !== 0) {
        return nameCompare;
      }
      return String(a.areaName || '').localeCompare(String(b.areaName || ''));
    });
}

export function summarizeProductPrices(
  reports,
  { areaId, productId, now = new Date(), recentDays = RECENT_DAYS_WINDOW } = {}
) {
  const usualSummary = calculateUsualPrice(reports, {
    areaId,
    productId,
    now,
  });

  const shops = compareShopsForProduct(usualSummary.keptReports, {
    areaId,
    productId,
    usualPrice: usualSummary.usualPrice,
    hasEnoughReports: usualSummary.hasEnoughReports,
    now,
    recentDays,
  });

  const aboveUsualPriceCount = shops.filter(
    (shop) => shop.isAboveUsualPrice
  ).length;

  return {
    ...usualSummary,
    shops,
    aboveUsualPriceCount,
  };
}
