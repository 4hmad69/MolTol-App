import { categories as localCategories } from '../data/catalog.js';
import {
  createAllAreasSelection,
  isAllAreasSelection,
  slugify,
} from '../data/models.js';
import { summarizeProductPrices } from '../utils/priceCalculation.js';

export const LOAD_PRICES_ERROR_MESSAGE =
  'Could not load prices. Check your internet';

const defaultProductByCategorySlug = new Map(
  localCategories.map((category) => [category.id, category.defaultProductId])
);

export function getFriendlyLoadErrorMessage(error, fallbackMessage) {
  const message = String(error?.message || error || '').toLowerCase();

  if (message.includes('not configured') || message.includes('missing expo_public')) {
    return 'Supabase is not configured. Check your environment settings.';
  }
  if (
    message.includes('network') ||
    message.includes('fetch') ||
    message.includes('failed to fetch') ||
    message.includes('timeout')
  ) {
    return LOAD_PRICES_ERROR_MESSAGE;
  }
  return fallbackMessage || LOAD_PRICES_ERROR_MESSAGE;
}

export function mapDbReportToCalculationReport(row) {
  return {
    id: row.id,
    productId: row.product_id,
    areaId: row.area_id,
    areaName: row.areas?.name || null,
    shopId: row.shop_id,
    shopAreaId: row.shops?.area_id ?? null,
    shopName: row.shops?.name || 'Unknown Shop',
    submittedBy: row.submitted_by || null,
    quantity: Number(row.quantity),
    quantityUnit: row.quantity_unit,
    originalPrice: Number(row.original_price),
    normalizedPrice: Number(row.normalized_price),
    comparisonUnit: row.comparison_unit,
    isApproved: row.is_approved === true,
    createdAt: row.created_at,
    isDemo: false,
  };
}

export async function fetchCategories(client) {
  if (!client || typeof client.from !== 'function') {
    return {
      data: [],
      error: new Error('Supabase client is not configured.'),
      errorMessage: 'Supabase is not configured. Check your environment settings.',
    };
  }

  try {
    const { data, error } = await client
      .from('categories')
      .select('id, slug, name, description, icon')
      .order('name', { ascending: true });

    if (error) {
      return {
        data: [],
        error,
        errorMessage: getFriendlyLoadErrorMessage(error),
      };
    }

    return {
      data: data || [],
      error: null,
      errorMessage: null,
    };
  } catch (error) {
    return {
      data: [],
      error,
      errorMessage: getFriendlyLoadErrorMessage(error),
    };
  }
}

export async function fetchAreas(client) {
  if (!client || typeof client.from !== 'function') {
    return {
      data: [],
      error: new Error('Supabase client is not configured.'),
      errorMessage: 'Supabase is not configured. Check your environment settings.',
    };
  }

  try {
    const { data, error } = await client
      .from('areas')
      .select('id, slug, name')
      .order('name', { ascending: true });

    if (error) {
      return {
        data: [],
        error,
        errorMessage: getFriendlyLoadErrorMessage(error),
      };
    }

    return {
      data: data || [],
      error: null,
      errorMessage: null,
    };
  } catch (error) {
    return {
      data: [],
      error,
      errorMessage: getFriendlyLoadErrorMessage(error),
    };
  }
}

export async function fetchProducts(client) {
  if (!client || typeof client.from !== 'function') {
    return {
      data: [],
      error: new Error('Supabase client is not configured.'),
      errorMessage: 'Supabase is not configured. Check your environment settings.',
    };
  }

  try {
    const { data, error } = await client
      .from('products')
      .select('id, slug, category_id, name, unit, comparison_unit')
      .order('name', { ascending: true });

    if (error) {
      return {
        data: [],
        error,
        errorMessage: getFriendlyLoadErrorMessage(error),
      };
    }

    return {
      data: (data || []).map((row) => ({
        id: row.id,
        slug: row.slug,
        categoryId: row.category_id,
        name: row.name,
        unit: row.unit,
        comparisonUnit: row.comparison_unit,
      })),
      error: null,
      errorMessage: null,
    };
  } catch (error) {
    return {
      data: [],
      error,
      errorMessage: getFriendlyLoadErrorMessage(error),
    };
  }
}

export async function fetchAreaReports(
  client,
  { areaId, productId, productIds } = {}
) {
  if (!client || typeof client.from !== 'function') {
    return {
      data: [],
      error: new Error('Supabase client is not configured.'),
      errorMessage: 'Supabase is not configured. Check your environment settings.',
    };
  }

  if (!areaId) {
    return {
      data: [],
      error: new Error('Missing areaId.'),
      errorMessage: 'Please select a neighbourhood area.',
    };
  }

  if (Array.isArray(productIds) && productIds.length === 0) {
    return {
      data: [],
      error: null,
      errorMessage: null,
    };
  }

  try {
    let query = client
      .from('price_reports')
      .select(
        'id, product_id, area_id, shop_id, submitted_by, quantity, quantity_unit, original_price, normalized_price, comparison_unit, is_approved, created_at, areas(id, name), shops(id, area_id, name)'
      )
      .eq('area_id', areaId)
      .eq('is_approved', true);

    if (productId) {
      query = query.eq('product_id', productId);
    } else if (Array.isArray(productIds) && productIds.length > 0) {
      query = query.in('product_id', productIds);
    }

    query = query.order('created_at', { ascending: false });

    const { data, error } = await query;

    if (error) {
      return {
        data: [],
        error,
        errorMessage: getFriendlyLoadErrorMessage(error),
      };
    }

    const productIdSet =
      !productId && Array.isArray(productIds) && productIds.length > 0
        ? new Set(productIds)
        : null;

    const filteredReports = (data || [])
      .map(mapDbReportToCalculationReport)
      .filter((report) => {
        if (!report.isApproved) {
          return false;
        }
        if (report.areaId !== areaId) {
          return false;
        }
        if (report.shopAreaId && report.shopAreaId !== areaId) {
          return false;
        }
        if (productId && report.productId !== productId) {
          return false;
        }
        if (productIdSet && !productIdSet.has(report.productId)) {
          return false;
        }
        return true;
      });

    return {
      data: filteredReports,
      error: null,
      errorMessage: null,
    };
  } catch (error) {
    return {
      data: [],
      error,
      errorMessage: getFriendlyLoadErrorMessage(error),
    };
  }
}

export async function fetchAllAreasReports(
  client,
  { productId, productIds, areaById } = {}
) {
  if (!client || typeof client.from !== 'function') {
    return {
      data: [],
      error: new Error('Supabase client is not configured.'),
      errorMessage: 'Supabase is not configured. Check your environment settings.',
    };
  }

  if (Array.isArray(productIds) && productIds.length === 0) {
    return {
      data: [],
      error: null,
      errorMessage: null,
    };
  }

  try {
    let query = client
      .from('price_reports')
      .select(
        'id, product_id, area_id, shop_id, submitted_by, quantity, quantity_unit, original_price, normalized_price, comparison_unit, is_approved, created_at, areas(id, name), shops(id, area_id, name)'
      )
      .eq('is_approved', true);

    if (productId) {
      query = query.eq('product_id', productId);
    } else if (Array.isArray(productIds) && productIds.length > 0) {
      query = query.in('product_id', productIds);
    }

    query = query.order('created_at', { ascending: false });

    const { data, error } = await query;

    if (error) {
      return {
        data: [],
        error,
        errorMessage: getFriendlyLoadErrorMessage(error),
      };
    }

    const productIdSet =
      !productId && Array.isArray(productIds) && productIds.length > 0
        ? new Set(productIds)
        : null;

    const filteredReports = (data || [])
      .map((row) => {
        const mapped = mapDbReportToCalculationReport(row);
        if (!mapped.areaName && areaById && areaById.has(mapped.areaId)) {
          mapped.areaName = areaById.get(mapped.areaId).name;
        }
        return mapped;
      })
      .filter((report) => {
        if (!report.isApproved) {
          return false;
        }
        if (!report.areaId) {
          return false;
        }
        if (report.shopAreaId && report.shopAreaId !== report.areaId) {
          return false;
        }
        if (productId && report.productId !== productId) {
          return false;
        }
        if (productIdSet && !productIdSet.has(report.productId)) {
          return false;
        }
        return true;
      });

    return {
      data: filteredReports,
      error: null,
      errorMessage: null,
    };
  } catch (error) {
    return {
      data: [],
      error,
      errorMessage: getFriendlyLoadErrorMessage(error),
    };
  }
}

export async function fetchHomePriceData(
  client,
  { areaName, featuredProductNames = [], now = new Date() } = {}
) {
  if (!client || typeof client.from !== 'function') {
    return {
      ok: false,
      area: null,
      categories: [],
      featuredSummaries: [],
      error: new Error('Supabase client is not configured.'),
      errorMessage: 'Supabase is not configured. Check your environment settings.',
    };
  }

  try {
    const [categoriesRes, areasRes, productsRes] = await Promise.all([
      fetchCategories(client),
      fetchAreas(client),
      fetchProducts(client),
    ]);

    if (categoriesRes.error) {
      return {
        ok: false,
        area: null,
        categories: [],
        featuredSummaries: [],
        error: categoriesRes.error,
        errorMessage: categoriesRes.errorMessage,
      };
    }

    if (areasRes.error) {
      return {
        ok: false,
        area: null,
        categories: [],
        featuredSummaries: [],
        error: areasRes.error,
        errorMessage: areasRes.errorMessage,
      };
    }

    if (productsRes.error) {
      return {
        ok: false,
        area: null,
        categories: [],
        featuredSummaries: [],
        error: productsRes.error,
        errorMessage: productsRes.errorMessage,
      };
    }

    const dbAreas = areasRes.data;
    if (dbAreas.length === 0) {
      return {
        ok: false,
        area: null,
        categories: [],
        featuredSummaries: [],
        error: new Error('No areas available.'),
        errorMessage: 'No areas are available right now. Please try again.',
      };
    }

    const isAllAreas = isAllAreasSelection(areaName);
    const areaSlug = slugify(areaName);
    const selectedArea = isAllAreas
      ? createAllAreasSelection()
      : (areaSlug ? dbAreas.find((a) => a.slug === areaSlug) : null) ||
        (areaName ? null : dbAreas[0] || null);

    if (!selectedArea) {
      return {
        ok: false,
        area: null,
        isAllAreas: false,
        categories: [],
        featuredSummaries: [],
        error: new Error('Area not found.'),
        errorMessage: 'The selected area could not be found. Please choose another area.',
      };
    }

    const areaById = new Map(dbAreas.map((area) => [area.id, area]));
    const dbProducts = productsRes.data;
    const productBySlug = new Map(dbProducts.map((p) => [p.slug, p]));
    const productsByCategoryId = new Map();
    for (const product of dbProducts) {
      if (!productsByCategoryId.has(product.categoryId)) {
        productsByCategoryId.set(product.categoryId, []);
      }
      productsByCategoryId.get(product.categoryId).push(product);
    }

    const mappedCategories = categoriesRes.data.map((category) => {
      const preferredSlug = defaultProductByCategorySlug.get(category.slug);
      const preferredProduct = preferredSlug ? productBySlug.get(preferredSlug) : null;
      const categoryProducts = productsByCategoryId.get(category.id) || [];
      const targetProduct = preferredProduct || categoryProducts[0] || null;
      return {
        ...category,
        targetProductName: targetProduct ? targetProduct.name : null,
      };
    });

    const categoryById = new Map(
      categoriesRes.data.map((category) => [category.id, category])
    );

    const featuredProducts =
      featuredProductNames.length > 0
        ? featuredProductNames
            .map((name) => productBySlug.get(slugify(name)))
            .filter(Boolean)
        : dbProducts.slice(0, 9);

    const featuredIdSet = new Set(featuredProducts.map((product) => product.id));

    const reportsRes =
      dbProducts.length > 0
        ? isAllAreas
          ? await fetchAllAreasReports(client, { areaById })
          : await fetchAreaReports(client, {
              areaId: selectedArea.id,
            })
        : { data: [], error: null, errorMessage: null };

    if (reportsRes.error) {
      return {
        ok: false,
        area: selectedArea,
        isAllAreas,
        categories: mappedCategories,
        products: dbProducts,
        featuredSummaries: [],
        productSummaries: [],
        error: reportsRes.error,
        errorMessage: reportsRes.errorMessage,
      };
    }

    const summaryByProductId = new Map();
    const productSummaries = dbProducts.map((product) => {
      const category = categoryById.get(product.categoryId) || null;
      const summary = summarizeProductPrices(reportsRes.data, {
        areaId: isAllAreas ? undefined : selectedArea.id,
        productId: product.id,
        now,
      });
      const entry = {
        product,
        category,
        summary,
        isFeatured: featuredIdSet.has(product.id),
      };
      summaryByProductId.set(product.id, entry);
      return entry;
    });

    const featuredSummaries = featuredProducts
      .map((product) => summaryByProductId.get(product.id))
      .filter(Boolean);

    return {
      ok: true,
      area: selectedArea,
      isAllAreas,
      categories: mappedCategories,
      products: dbProducts,
      featuredSummaries,
      productSummaries,
      areaCount: dbAreas.length,
      error: null,
      errorMessage: null,
    };
  } catch (error) {
    return {
      ok: false,
      area: null,
      categories: [],
      featuredSummaries: [],
      error,
      errorMessage: getFriendlyLoadErrorMessage(error),
    };
  }
}

export async function fetchItemPriceData(
  client,
  { areaName, productIdentifier, now = new Date() } = {}
) {
  if (!client || typeof client.from !== 'function') {
    return {
      ok: false,
      area: null,
      product: null,
      summary: null,
      reports: [],
      error: new Error('Supabase client is not configured.'),
      errorMessage: 'Supabase is not configured. Check your environment settings.',
    };
  }

  try {
    const isAllAreas = isAllAreasSelection(areaName);
    const areaSlug = slugify(areaName);
    const productSlug = slugify(productIdentifier);

    if (!isAllAreas && !areaSlug) {
      return {
        ok: false,
        area: null,
        isAllAreas: false,
        product: null,
        summary: null,
        reports: [],
        error: new Error('Missing area.'),
        errorMessage: 'Please select a neighbourhood area.',
      };
    }

    if (!productSlug) {
      return {
        ok: false,
        area: null,
        isAllAreas,
        product: null,
        summary: null,
        reports: [],
        error: new Error('Missing product.'),
        errorMessage: 'Please select a grocery item.',
      };
    }

    const [areaRes, productRes] = isAllAreas
      ? [
          { data: createAllAreasSelection(), error: null },
          await client
            .from('products')
            .select('id, slug, category_id, name, unit, comparison_unit')
            .eq('slug', productSlug)
            .maybeSingle(),
        ]
      : await Promise.all([
          client.from('areas').select('id, slug, name').eq('slug', areaSlug).maybeSingle(),
          client
            .from('products')
            .select('id, slug, category_id, name, unit, comparison_unit')
            .eq('slug', productSlug)
            .maybeSingle(),
        ]);

    if (areaRes.error) {
      return {
        ok: false,
        area: null,
        isAllAreas,
        product: null,
        summary: null,
        reports: [],
        error: areaRes.error,
        errorMessage: getFriendlyLoadErrorMessage(areaRes.error),
      };
    }

    if (productRes.error) {
      return {
        ok: false,
        area: null,
        isAllAreas,
        product: null,
        summary: null,
        reports: [],
        error: productRes.error,
        errorMessage: getFriendlyLoadErrorMessage(productRes.error),
      };
    }

    if (!areaRes.data) {
      return {
        ok: false,
        area: null,
        isAllAreas: false,
        product: null,
        summary: null,
        reports: [],
        error: new Error('Area not found.'),
        errorMessage: 'The selected area could not be found. Please choose another area.',
      };
    }

    if (!productRes.data) {
      return {
        ok: false,
        area: areaRes.data,
        isAllAreas,
        product: null,
        summary: null,
        reports: [],
        error: new Error('Product not found.'),
        errorMessage: 'The selected grocery item could not be found.',
      };
    }

    const product = {
      id: productRes.data.id,
      slug: productRes.data.slug,
      categoryId: productRes.data.category_id,
      name: productRes.data.name,
      unit: productRes.data.unit,
      comparisonUnit: productRes.data.comparison_unit,
    };

    const reportsRes = isAllAreas
      ? await fetchAllAreasReports(client, { productId: product.id })
      : await fetchAreaReports(client, {
          areaId: areaRes.data.id,
          productId: product.id,
        });

    if (reportsRes.error) {
      return {
        ok: false,
        area: areaRes.data,
        isAllAreas,
        product,
        summary: null,
        reports: [],
        error: reportsRes.error,
        errorMessage: reportsRes.errorMessage,
      };
    }

    const summary = summarizeProductPrices(reportsRes.data, {
      areaId: isAllAreas ? undefined : areaRes.data.id,
      productId: product.id,
      now,
    });

    return {
      ok: true,
      area: areaRes.data,
      isAllAreas,
      product,
      summary,
      reports: reportsRes.data,
      error: null,
      errorMessage: null,
    };
  } catch (error) {
    return {
      ok: false,
      area: null,
      product: null,
      summary: null,
      reports: [],
      error,
      errorMessage: getFriendlyLoadErrorMessage(error),
    };
  }
}
