import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import SearchBar from '@/components/SearchBar';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateCard';
import {
  Colors,
  MaxContentWidth,
  Radii,
  Shadows,
  Spacing,
  TouchTarget,
  Typography,
} from '@/constants/theme';
import { useArea } from '@/contexts/AreaContext';
import { defaultArea, defaultProduct, getSingleParam, isAllAreasSelection } from '@/data';
import { fetchItemPriceData, supabase } from '@/lib';
import { formatCurrency } from '@/utils';

const colors = Colors.light;

export default function ItemPricesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { item, area } = useLocalSearchParams();
  const { selectedArea: contextArea } = useArea();

  const itemParam = getSingleParam(item, defaultProduct.name);
  const areaParam = getSingleParam(area, contextArea || defaultArea.name);

  const [itemData, setItemData] = useState(null);
  const [shopQuery, setShopQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const latestRequestIdRef = useRef(0);

  const loadItemPrices = useCallback(
    async ({ isRefresh = false } = {}) => {
      const requestId = latestRequestIdRef.current + 1;
      latestRequestIdRef.current = requestId;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
        setItemData(null);
      }
      setErrorMessage(null);

      try {
        const result = await fetchItemPriceData(supabase, {
          areaName: areaParam,
          productIdentifier: itemParam,
        });

        if (latestRequestIdRef.current !== requestId) {
          return;
        }

        if (!result.ok) {
          setItemData(null);
          setErrorMessage(result.errorMessage);
        } else {
          setItemData(result);
        }
      } catch {
        if (latestRequestIdRef.current !== requestId) {
          return;
        }
        setItemData(null);
        setErrorMessage('Could not load prices. Check your internet');
      } finally {
        if (latestRequestIdRef.current === requestId) {
          if (isRefresh) {
            setRefreshing(false);
          } else {
            setLoading(false);
          }
        }
      }
    },
    [areaParam, itemParam]
  );

  useFocusEffect(
    useCallback(() => {
      loadItemPrices();
    }, [loadItemPrices])
  );

  const product = itemData?.product || null;
  const isAllAreas = Boolean(itemData?.isAllAreas || isAllAreasSelection(areaParam));
  const currentAreaName = itemData?.area?.name || areaParam;
  const productName = product?.name || itemParam;
  const unitLabel = product ? `1 ${product.comparisonUnit}` : '';

  const priceSummary = itemData?.summary || null;
  const sortedShops = useMemo(() => priceSummary?.shops || [], [priceSummary]);
  const reportCount = priceSummary?.validReportCount || 0;
  const excludedOutlierCount = priceSummary?.excludedOutlierCount || 0;
  const usualPrice = priceSummary?.usualPrice ?? null;
  const hasEnoughReports = Boolean(priceSummary?.hasEnoughReports);

  // Highlight cheapest shop only when valid comparison data exists (>= 2 shops and enough reports).
  const canHighlightCheapest = hasEnoughReports && sortedShops.length >= 2;
  const cheapestPrice = canHighlightCheapest ? sortedShops[0].price : null;

  const normalizedShopQuery = shopQuery.trim().toLowerCase();
  const visibleShops = useMemo(() => {
    if (!normalizedShopQuery) {
      return sortedShops;
    }
    return sortedShops.filter(
      (shop) =>
        shop.name.toLowerCase().includes(normalizedShopQuery) ||
        String(shop.areaName || '').toLowerCase().includes(normalizedShopQuery)
    );
  }, [normalizedShopQuery, sortedShops]);

  const formatPrice = (price) => formatCurrency(price);

  const isAboveUsualPrice = (shop) => Boolean(shop.isAboveUsualPrice);

  const handleReportPrice = () => {
    router.push({
      pathname: '/report-price',
      params: {
        item: productName,
        area: currentAreaName,
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.container}>
          <View style={styles.headerOuter}>
            <View style={styles.headerInner}>
              <Pressable
                style={({ pressed }) => [
                  styles.backButton,
                  pressed && styles.pressed,
                ]}
                onPress={() => router.back()}
                accessibilityRole="button"
                accessibilityLabel="Go back"
              >
                <Ionicons name="arrow-back" size={21} color={colors.primary} />
              </Pressable>

              <Text style={styles.headerTitle} numberOfLines={1}>
                Item Prices
              </Text>

              <View style={styles.headerSpacer} />
            </View>
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={[
              styles.content,
              { paddingBottom: Math.max(insets.bottom + 20, Spacing.five) },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadItemPrices({ isRefresh: true })}
                tintColor={colors.secondary}
                colors={[colors.secondary]}
              />
            }
          >
            {loading ? (
              <LoadingState message="Loading prices" />
            ) : errorMessage ? (
              <ErrorState
                title={errorMessage}
                onRetry={() => loadItemPrices()}
                retryLabel="Try again"
              />
            ) : (
              <View style={styles.bodyWrapper}>
                <View style={[styles.productCard, Shadows?.card]}>
                  <View style={styles.productIconBox}>
                    <Ionicons
                      name="basket-outline"
                      size={27}
                      color={colors.secondary}
                    />
                  </View>

                  <View style={styles.productCopy}>
                    <Text style={styles.productName}>{productName}</Text>
                    <Text style={styles.productUnit}>
                      Compared per {unitLabel}
                      {product?.unit ? ` · Pack: ${product.unit}` : ''}
                    </Text>
                    <View style={styles.areaBadge}>
                      <Ionicons
                        name={isAllAreas ? 'globe-outline' : 'location'}
                        size={13}
                        color={colors.secondary}
                      />
                      <Text style={styles.areaBadgeText}>
                        {isAllAreas
                          ? 'All Areas · All neighbourhoods'
                          : currentAreaName}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={[styles.usualPriceCard, Shadows?.card]}>
                  <View style={styles.usualPriceTopRow}>
                    <Text style={styles.usualPriceLabel}>Usual Price</Text>
                    <View style={styles.reportCountPill}>
                      <Ionicons
                        name="document-text-outline"
                        size={13}
                        color={colors.secondary}
                      />
                      <Text style={styles.reportCountPillText}>
                        {reportCount} report{reportCount === 1 ? '' : 's'}
                      </Text>
                    </View>
                  </View>

                  {hasEnoughReports ? (
                    <View style={styles.usualPriceValueRow}>
                      <Text style={styles.usualPriceValue}>
                        {formatPrice(usualPrice)}
                      </Text>
                      <Text style={styles.usualPriceUnit}>
                        per {unitLabel}
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.notEnoughStrip}>
                      <Ionicons
                        name="information-circle-outline"
                        size={18}
                        color={colors.secondary}
                      />
                      <Text style={styles.notEnoughText}>
                        Not enough reports yet · need 3 valid reports
                      </Text>
                    </View>
                  )}

                  {excludedOutlierCount > 0 ? (
                    <View style={styles.outlierPill}>
                      <Ionicons
                        name="shield-checkmark-outline"
                        size={14}
                        color={colors.secondary}
                      />
                      <Text style={styles.outlierNote}>
                        {excludedOutlierCount} extreme price
                        {excludedOutlierCount === 1 ? '' : 's'} left out
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.shopSection}>
                  <View style={styles.sectionHeaderRow}>
                    <View style={styles.sectionHeaderCopy}>
                      <Text style={styles.sectionTitle}>Compare Shops</Text>
                      <Text style={styles.sectionSubtitle}>
                        {isAllAreas
                          ? 'Latest approved prices across all neighbourhoods, cheapest first'
                          : 'Latest approved prices, cheapest first'}
                      </Text>
                    </View>

                    {normalizedShopQuery ? (
                      <Pressable
                        onPress={() => setShopQuery('')}
                        style={({ pressed }) => [
                          styles.resetChip,
                          pressed && styles.pressed,
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel="Clear shop search"
                      >
                        <Ionicons
                          name="close-outline"
                          size={16}
                          color={colors.primary}
                        />
                        <Text style={styles.resetChipText}>Reset</Text>
                      </Pressable>
                    ) : null}
                  </View>

                  {sortedShops.length > 0 ? (
                    <SearchBar
                      value={shopQuery}
                      onChangeText={setShopQuery}
                      placeholder={
                        isAllAreas
                          ? 'Search shop or neighbourhood...'
                          : 'Search shop name...'
                      }
                      accessibilityLabel={
                        isAllAreas
                          ? 'Search shops or neighbourhoods'
                          : 'Search shops'
                      }
                      style={styles.shopSearchBar}
                    />
                  ) : null}

                  {sortedShops.length === 0 ? (
                    <EmptyState
                      icon="storefront-outline"
                      title="No reports yet for this item in this area"
                      description="Be the first shopper to share a local price here."
                    />
                  ) : visibleShops.length === 0 ? (
                    <EmptyState
                      icon="search-outline"
                      title="No matching shops"
                      description={`No shop matches "${shopQuery.trim()}" in ${currentAreaName}.`}
                      actionLabel="Clear search"
                      onAction={() => setShopQuery('')}
                    />
                  ) : (
                    <View style={styles.shopList}>
                      {visibleShops.map((shop) => {
                        const flagged = isAboveUsualPrice(shop);
                        const isCheapest =
                          canHighlightCheapest &&
                          shop.price === cheapestPrice &&
                          !flagged;
                        const recentLabel = `${shop.recentReports} recent report${shop.recentReports === 1 ? '' : 's'}`;
                        const shopA11yLabel = `${shop.name}, ${formatPrice(shop.price)} per ${unitLabel}, ${recentLabel}${isCheapest ? ', cheapest shop' : ''}${flagged ? ', above usual price' : ''}`;

                        return (
                          <View
                            key={shop.id || shop.name}
                            accessible
                            accessibilityLabel={shopA11yLabel}
                            style={[
                              styles.shopCard,
                              Shadows?.card,
                              isCheapest && styles.shopCardCheapest,
                              flagged && styles.shopCardFlagged,
                            ]}
                          >
                            <View style={styles.shopTop}>
                              <View
                                style={[
                                  styles.shopIconBox,
                                  isCheapest && styles.shopIconBoxCheapest,
                                ]}
                              >
                                <Ionicons
                                  name="storefront-outline"
                                  size={21}
                                  color={
                                    isCheapest
                                      ? colors.white
                                      : colors.secondary
                                  }
                                />
                              </View>

                              <View style={styles.shopDetails}>
                                <Text style={styles.shopName} numberOfLines={2}>
                                  {shop.name}
                                </Text>
                                {isAllAreas && shop.areaName ? (
                                  <View style={styles.shopAreaRow}>
                                    <Ionicons
                                      name="location-outline"
                                      size={12}
                                      color={colors.secondary}
                                    />
                                    <Text
                                      style={styles.shopAreaText}
                                      numberOfLines={1}
                                    >
                                      {shop.areaName}
                                    </Text>
                                  </View>
                                ) : null}
                                <Text style={styles.shopReportCount}>
                                  {recentLabel}
                                </Text>
                              </View>

                              <View style={styles.shopPriceCol}>
                                <Text
                                  style={[
                                    styles.shopPrice,
                                    isCheapest && styles.shopPriceCheapest,
                                  ]}
                                >
                                  {formatPrice(shop.price)}
                                </Text>
                                <Text style={styles.shopPriceUnit}>
                                  per {unitLabel}
                                </Text>
                              </View>
                            </View>

                            {isCheapest || flagged ? (
                              <View style={styles.badgeRow}>
                                {isCheapest ? (
                                  <View style={styles.cheapestBadge}>
                                    <Ionicons
                                      name="checkmark-circle-outline"
                                      size={14}
                                      color={colors.successText}
                                    />
                                    <Text style={styles.cheapestBadgeText}>
                                      Cheapest
                                    </Text>
                                  </View>
                                ) : null}

                                {flagged ? (
                                  <View style={styles.warningBadge}>
                                    <Ionicons
                                      name="alert-circle-outline"
                                      size={14}
                                      color={colors.dangerText}
                                    />
                                    <Text style={styles.warningBadgeText}>
                                      Above usual price
                                    </Text>
                                  </View>
                                ) : null}
                              </View>
                            ) : null}
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>

                <Pressable
                  style={({ pressed }) => [
                    styles.reportButton,
                    Shadows?.card,
                    pressed && styles.pressed,
                  ]}
                  onPress={handleReportPrice}
                  accessibilityRole="button"
                  accessibilityLabel={`Report a price for ${productName} in ${currentAreaName}`}
                >
                  <Ionicons
                    name="add-circle-outline"
                    size={20}
                    color={colors.white}
                  />
                  <Text style={styles.reportButtonText}>Report a Price</Text>
                </Pressable>
              </View>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  headerOuter: {
    width: '100%',
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: 'center',
  },
  headerInner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingVertical: 13,
    gap: Spacing.two + 4,
  },
  backButton: {
    width: TouchTarget.min,
    height: TouchTarget.min,
    borderRadius: 12,
    backgroundColor: colors.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: Typography.title,
    fontWeight: '800',
    color: colors.primary,
  },
  headerSpacer: {
    width: TouchTarget.min,
  },
  scrollView: {
    flex: 1,
    width: '100%',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  bodyWrapper: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: 14,
  },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.lg,
    padding: 15,
  },
  productIconBox: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: colors.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  productCopy: {
    flex: 1,
    gap: Spacing.one,
  },
  productName: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.primary,
    lineHeight: 24,
  },
  productUnit: {
    fontSize: Typography.caption,
    color: colors.mutedText,
    ...Typography.tabularNums,
  },
  areaBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    backgroundColor: colors.lightGreen,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    marginTop: 2,
  },
  areaBadgeText: {
    fontSize: Typography.caption,
    fontWeight: '700',
    color: colors.secondary,
  },
  usualPriceCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.lg,
    padding: 15,
    gap: 10,
  },
  usualPriceTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  usualPriceLabel: {
    fontSize: Typography.subtitle,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  reportCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    backgroundColor: colors.background,
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  reportCountPillText: {
    fontSize: Typography.caption,
    fontWeight: '600',
    color: colors.secondary,
    ...Typography.tabularNums,
  },
  usualPriceValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.two,
    paddingVertical: 2,
  },
  usualPriceValue: {
    fontSize: Typography.heroPrice,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: -0.6,
    ...Typography.tabularNums,
  },
  usualPriceUnit: {
    fontSize: Typography.subtitle,
    fontWeight: '600',
    color: colors.mutedText,
  },
  notEnoughStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: colors.background,
    borderRadius: Radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  notEnoughText: {
    flex: 1,
    fontSize: Typography.subtitle,
    fontWeight: '600',
    color: colors.primary,
    lineHeight: 18,
  },
  outlierPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.lightGreen,
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  outlierNote: {
    fontSize: Typography.caption,
    fontWeight: '600',
    color: colors.secondary,
    ...Typography.tabularNums,
  },
  shopSection: {
    gap: 11,
    marginTop: 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionHeaderCopy: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: Typography.title,
    fontWeight: '800',
    color: colors.primary,
  },
  sectionSubtitle: {
    fontSize: Typography.caption,
    color: colors.mutedText,
    marginTop: Spacing.half,
  },
  resetChip: {
    minHeight: TouchTarget.min,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.lightGreen,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: Radii.pill,
    paddingVertical: Spacing.two,
    paddingHorizontal: 14,
  },
  resetChipText: {
    fontSize: Typography.subtitle,
    fontWeight: '700',
    color: colors.primary,
  },
  shopSearchBar: {
    marginBottom: 2,
  },
  shopList: {
    gap: 10,
  },
  shopCard: {
    minHeight: 72,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.lg,
    padding: 14,
  },
  shopCardCheapest: {
    borderColor: colors.secondary,
    borderWidth: 1.5,
  },
  shopCardFlagged: {
    borderColor: colors.dangerBorder,
  },
  shopTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  shopIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shopIconBoxCheapest: {
    backgroundColor: colors.secondary,
  },
  shopDetails: {
    flex: 1,
    minWidth: 0,
  },
  shopName: {
    fontSize: Typography.body,
    fontWeight: '700',
    color: colors.primary,
    lineHeight: 19,
  },
  shopAreaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  shopAreaText: {
    fontSize: Typography.caption,
    fontWeight: '600',
    color: colors.secondary,
    flexShrink: 1,
  },
  shopReportCount: {
    fontSize: Typography.caption,
    color: colors.mutedText,
    marginTop: 2,
    ...Typography.tabularNums,
  },
  shopPriceCol: {
    alignItems: 'flex-end',
    flexShrink: 0,
  },
  shopPrice: {
    fontSize: Typography.price,
    fontWeight: '800',
    color: colors.secondary,
    ...Typography.tabularNums,
  },
  shopPriceCheapest: {
    color: colors.primary,
  },
  shopPriceUnit: {
    fontSize: Typography.caption,
    color: colors.mutedText,
    marginTop: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginTop: 10,
  },
  cheapestBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    backgroundColor: colors.successBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.sm,
  },
  cheapestBadgeText: {
    color: colors.successText,
    fontSize: Typography.caption,
    fontWeight: '700',
  },
  warningBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    backgroundColor: colors.dangerBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.sm,
  },
  warningBadgeText: {
    color: colors.dangerText,
    fontSize: Typography.caption,
    fontWeight: '700',
  },
  reportButton: {
    width: '100%',
    backgroundColor: colors.primary,
    borderRadius: Radii.md,
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    marginTop: 4,
  },
  reportButtonText: {
    fontSize: Typography.body,
    fontWeight: '700',
    color: colors.white,
  },
  pressed: {
    opacity: 0.86,
  },
});
