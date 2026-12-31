import { isAllAreasSelection, slugify } from '../data/models.js';
import { validatePriceReportInput } from '../utils/priceNormalization.js';
import { getActiveAuthenticatedSession } from './auth.js';

const SHOP_NAME_MIN_LENGTH = 2;
const SHOP_NAME_MAX_LENGTH = 120;

export function getFriendlyReportErrorMessage(error) {
  const code = String(error?.code || '');
  const message = String(error?.message || error || '').toLowerCase();

  if (code === '23505') {
    return 'A matching shop already exists in this area. Please try again.';
  }
  if (code === '23503') {
    return 'The selected area, item, or shop could not be verified. Please check your selection and try again.';
  }
  if (code === '23514') {
    return 'Please check that the shop name (2–120 characters), quantity, and price are valid.';
  }
  if (code === '42501') {
    return 'Could not save report due to database permissions. Please try again.';
  }
  if (
    message.includes('network') ||
    message.includes('fetch') ||
    message.includes('failed to fetch') ||
    message.includes('timeout')
  ) {
    return 'Could not reach the server. Check your internet connection and try again.';
  }
  if (message.includes('not configured') || message.includes('missing')) {
    return 'Supabase is not configured. Check your environment settings.';
  }
  return 'Could not save your price report. Please try again.';
}

export async function fetchShopsForArea(client, areaIdentifier) {
  if (!client || typeof client.from !== 'function') {
    return {
      shops: [],
      error: new Error('Supabase client is not configured.'),
      errorMessage: 'Supabase is not configured. Check your environment settings.',
    };
  }

  try {
    const area = await resolveAreaRecord(client, areaIdentifier);
    if (area.error) {
      return {
        shops: [],
        error: area.error,
        errorMessage: area.errorMessage,
      };
    }

    const { data, error } = await client
      .from('shops')
      .select('id, area_id, name, created_at')
      .eq('area_id', area.data.id)
      .order('name', { ascending: true });

    if (error) {
      return {
        shops: [],
        error,
        errorMessage: getFriendlyReportErrorMessage(error),
      };
    }

    return {
      shops: data || [],
      error: null,
      errorMessage: null,
    };
  } catch (error) {
    return {
      shops: [],
      error,
      errorMessage: getFriendlyReportErrorMessage(error),
    };
  }
}

export async function resolveAreaRecord(client, areaIdentifier) {
  const raw = String(areaIdentifier ?? '').trim();
  const slug = slugify(raw);
  if (!raw || !slug) {
    const error = new Error('Missing area selection.');
    return {
      data: null,
      error,
      errorMessage: 'Please select a neighbourhood area.',
    };
  }

  if (isAllAreasSelection(raw)) {
    const error = new Error('All Areas cannot be used as a shop neighbourhood.');
    return {
      data: null,
      error,
      errorMessage: 'Please select a specific neighbourhood before reporting a price.',
    };
  }

  try {
    const { data, error } = await client
      .from('areas')
      .select('id, slug, name')
      .eq('slug', slug)
      .maybeSingle();

    if (error) {
      return {
        data: null,
        error,
        errorMessage: getFriendlyReportErrorMessage(error),
      };
    }

    if (!data) {
      const notFoundError = new Error('Area not found.');
      return {
        data: null,
        error: notFoundError,
        errorMessage: 'The selected area could not be found. Please choose your area again.',
      };
    }

    return { data, error: null, errorMessage: null };
  } catch (error) {
    return {
      data: null,
      error,
      errorMessage: getFriendlyReportErrorMessage(error),
    };
  }
}

export async function resolveProductRecord(client, product) {
  const rawId = slugify(product?.id || product?.name || '');
  if (!rawId) {
    const error = new Error('Missing product selection.');
    return {
      data: null,
      error,
      errorMessage: 'Please select a grocery item.',
    };
  }

  try {
    const { data, error } = await client
      .from('products')
      .select('id, slug, name, unit, comparison_unit')
      .eq('slug', rawId)
      .maybeSingle();

    if (error) {
      return {
        data: null,
        error,
        errorMessage: getFriendlyReportErrorMessage(error),
      };
    }

    if (!data) {
      const notFoundError = new Error('Product not found.');
      return {
        data: null,
        error: notFoundError,
        errorMessage: 'The selected grocery item could not be found.',
      };
    }

    return { data, error: null, errorMessage: null };
  } catch (error) {
    return {
      data: null,
      error,
      errorMessage: getFriendlyReportErrorMessage(error),
    };
  }
}

async function queryShopByNormalizedName(client, areaId, normalizedName) {
  return client
    .from('shops')
    .select('id, area_id, name, created_by')
    .eq('area_id', areaId)
    .eq('name_normalized', normalizedName)
    .maybeSingle();
}

export async function findOrCreateShop(client, { areaId, shopName, userId }) {
  const trimmedName = String(shopName ?? '').trim();
  if (
    trimmedName.length < SHOP_NAME_MIN_LENGTH ||
    trimmedName.length > SHOP_NAME_MAX_LENGTH
  ) {
    const error = new Error('Invalid shop name length.');
    return {
      data: null,
      created: false,
      error,
      errorMessage: 'Shop name must be between 2 and 120 characters.',
    };
  }

  const normalizedName = trimmedName.toLowerCase();
  try {
    const existing = await queryShopByNormalizedName(client, areaId, normalizedName);

    if (existing.error) {
      return {
        data: null,
        created: false,
        error: existing.error,
        errorMessage: getFriendlyReportErrorMessage(existing.error),
      };
    }

    if (existing.data) {
      return {
        data: existing.data,
        created: false,
        error: null,
        errorMessage: null,
      };
    }

    const inserted = await client
      .from('shops')
      .insert({
        area_id: areaId,
        name: trimmedName,
        created_by: userId,
      })
      .select('id, area_id, name, created_by')
      .single();

    if (inserted.error) {
      if (String(inserted.error.code || '') === '23505') {
        const retryExisting = await queryShopByNormalizedName(
          client,
          areaId,
          normalizedName
        );
        if (!retryExisting.error && retryExisting.data) {
          return {
            data: retryExisting.data,
            created: false,
            error: null,
            errorMessage: null,
          };
        }
      }

      return {
        data: null,
        created: false,
        error: inserted.error,
        errorMessage: getFriendlyReportErrorMessage(inserted.error),
      };
    }

    return {
      data: inserted.data,
      created: true,
      error: null,
      errorMessage: null,
    };
  } catch (error) {
    return {
      data: null,
      created: false,
      error,
      errorMessage: getFriendlyReportErrorMessage(error),
    };
  }
}

export async function submitPriceReport(
  client,
  { areaName, product, selectedShop, newShopName, quantity, price }
) {
  if (isAllAreasSelection(areaName)) {
    return {
      ok: false,
      title: 'Choose a neighbourhood',
      error:
        'All Areas is only for browsing and comparing prices. Please select a specific neighbourhood before submitting a price report.',
      field: 'area',
      requiresSpecificArea: true,
      rawError: null,
    };
  }

  const validation = validatePriceReportInput({
    product,
    area: areaName,
    selectedShop,
    newShopName,
    quantity,
    price,
  });

  if (!validation.valid) {
    return {
      ok: false,
      title: validation.title,
      error: validation.error,
      field: validation.field,
      rawError: null,
    };
  }

  const { shopName, normalized } = validation;
  if (
    shopName.length < SHOP_NAME_MIN_LENGTH ||
    shopName.length > SHOP_NAME_MAX_LENGTH
  ) {
    return {
      ok: false,
      title: 'Invalid Shop Name',
      error: 'Shop name must be between 2 and 120 characters.',
      field: 'shop',
      rawError: null,
    };
  }

  if (!client || typeof client.from !== 'function') {
    return {
      ok: false,
      title: 'Report not sent',
      error: 'Supabase is not configured. Check your environment settings.',
      rawError: null,
    };
  }

  try {
    const authResult = await getActiveAuthenticatedSession(client);
    if (!authResult.isAuthenticated || !authResult.userId) {
      const isAuthFailure =
        authResult.isAnonymous ||
        authResult.expired ||
        (!authResult.session &&
          authResult.error?.message === 'Authentication required.');
      return {
        ok: false,
        title: isAuthFailure
          ? authResult.expired
            ? 'Session expired'
            : 'Login required'
          : 'Report not sent',
        error:
          authResult.errorMessage ||
          (isAuthFailure
            ? 'Please log in with your email account to submit a price report.'
            : 'Could not save your price report. Please try again.'),
        requiresAuth: isAuthFailure,
        isAnonymous: Boolean(authResult.isAnonymous),
        expired: Boolean(authResult.expired),
        rawError: authResult.error,
      };
    }

    const userId = authResult.userId;

    const [areaResult, productResult] = await Promise.all([
      resolveAreaRecord(client, areaName),
      resolveProductRecord(client, product),
    ]);

    if (areaResult.error || !areaResult.data) {
      return {
        ok: false,
        title: 'Report not sent',
        error: areaResult.errorMessage,
        rawError: areaResult.error,
      };
    }

    if (productResult.error || !productResult.data) {
      return {
        ok: false,
        title: 'Report not sent',
        error: productResult.errorMessage,
        rawError: productResult.error,
      };
    }

    const shopResult = await findOrCreateShop(client, {
      areaId: areaResult.data.id,
      shopName,
      userId,
    });

    if (shopResult.error || !shopResult.data) {
      return {
        ok: false,
        title: 'Report not sent',
        error: shopResult.errorMessage,
        rawError: shopResult.error,
      };
    }

    const { data: report, error: insertError } = await client
      .from('price_reports')
      .insert({
        product_id: productResult.data.id,
        area_id: areaResult.data.id,
        shop_id: shopResult.data.id,
        submitted_by: userId,
        quantity: normalized.quantity,
        quantity_unit: normalized.quantityUnit,
        original_price: normalized.originalPrice,
        normalized_price: normalized.normalizedPrice,
        comparison_unit: normalized.comparisonUnit,
      })
      .select(
        'id, product_id, area_id, shop_id, submitted_by, quantity, quantity_unit, original_price, normalized_price, comparison_unit, created_at'
      )
      .single();

    if (insertError || !report) {
      return {
        ok: false,
        title: 'Report not sent',
        error: getFriendlyReportErrorMessage(insertError),
        rawError: insertError,
      };
    }

    return {
      ok: true,
      report,
      area: areaResult.data,
      product: productResult.data,
      shop: shopResult.data,
      shopCreated: shopResult.created,
      userId,
      reusedSession: true,
      normalized,
    };
  } catch (error) {
    return {
      ok: false,
      title: 'Report not sent',
      error: getFriendlyReportErrorMessage(error),
      rawError: error,
    };
  }
}
