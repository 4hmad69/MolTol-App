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
import { SafeAreaView } from 'react-native-safe-area-context';

import SearchBar from '@/components/SearchBar';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateCard';
import {
  Colors,
  MaxContentWidth,
  Radii,
  Shadows,
  Spacing,
} from '@/constants/theme';
import { defaultArea, defaultProduct, getSingleParam } from '@/data';
import { fetchItemPriceData, supabase } from '@/lib';
import { formatCurrency } from '@/utils';

const colors = Colors.light;

export default function ItemPricesScreen() {
  const router = useRouter();
  const { item, area } = useLocalSearchParams();

  const itemParam = getSingleParam(item, defaultProduct.name);
  const areaParam = getSingleParam(area, defaultArea.name);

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
    return sortedShops.filter((shop) =>
      shop.name.toLowerCase().includes(normalizedShopQuery)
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
            contentContainerStyle={styles.content}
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
                      size={28}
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
                        name="location"
                        size={13}
                        color={colors.secondary}
                      />
                      <Text style={styles.areaBadgeText}>
                        {currentAreaName}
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
                    <View style={styles.notEnoughBox}>
                      <Text style={styles.notEnoughTitle}>
                        Not enough reports yet
                      </Text>
                      <Text style={styles.notEnoughSubtitle}>
                        At least 3 valid reports are needed to calculate a usual
                        price.
                      </Text>
                    </View>
                  )}

                  {excludedOutlierCount > 0 ? (
                    <View style={styles.outlierPill}>
                      <Ionicons
                        name="shield-checkmark-outline"
                        size={13}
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
                        Latest approved prices, cheapest first
                      </Text>
                    </View>

                    {normalizedShopQuery ? (
                      <Pressable
                        onPress={() => setShopQuery('')}
                        style={({ pressed }) => [
                          styles.resetChip,
                          pressed && styles.pressed,
                        ]}
                        hitSlop={6}
                      >
                        <Ionicons
                          name="close-outline"
                          size={14}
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
                      placeholder="Search shop name..."
                      accessibilityLabel="Search shops"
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

                        return (
                          <View
                            key={shop.id || shop.name}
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
                                <Text style={styles.shopReportCount}>
                                  {shop.recentReports} recent report
                                  {shop.recentReports === 1 ? '' : 's'}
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
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primary,
  },
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
    width: '100%',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.five,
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
    width: 58,
    height: 58,
    borderRadius: 16,
    backgroundColor: colors.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  productCopy: {
    flex: 1,
    gap: 4,
  },
  productName: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.primary,
    lineHeight: 24,
  },
  productUnit: {
    fontSize: 12,
    color: colors.muted,
  },
  areaBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.lightGreen,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    marginTop: 4,
  },
  areaBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.secondary,
  },
  usualPriceCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.lg,
    padding: 16,
    gap: 10,
  },
  usualPriceTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  usualPriceLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  reportCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.background,
    borderRadius: Radii.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  reportCountPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.secondary,
  },
  usualPriceValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    paddingVertical: 2,
  },
  usualPriceValue: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: -0.6,
  },
  usualPriceUnit: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.muted,
  },
  notEnoughBox: {
    backgroundColor: colors.background,
    borderRadius: Radii.md,
    padding: 12,
    gap: 3,
  },
  notEnoughTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  notEnoughSubtitle: {
    fontSize: 12,
    color: colors.muted,
    lineHeight: 17,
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
    fontSize: 11,
    fontWeight: '600',
    color: colors.secondary,
  },
  shopSection: {
    gap: 11,
    marginTop: 4,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionHeaderCopy: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primary,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  resetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.lightGreen,
    borderRadius: Radii.pill,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  resetChipText: {
    fontSize: 12,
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
    borderColor: '#E5B4AE',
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
  },
  shopName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
    lineHeight: 19,
  },
  shopReportCount: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 3,
  },
  shopPriceCol: {
    alignItems: 'flex-end',
  },
  shopPrice: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.secondary,
  },
  shopPriceCheapest: {
    color: colors.primary,
  },
  shopPriceUnit: {
    fontSize: 10,
    color: colors.muted,
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 11,
  },
  cheapestBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.successBg,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radii.sm,
  },
  cheapestBadgeText: {
    color: colors.successText,
    fontSize: 11,
    fontWeight: '700',
  },
  warningBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.dangerBg,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radii.sm,
  },
  warningBadgeText: {
    color: colors.dangerText,
    fontSize: 11,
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
    gap: 8,
    marginTop: 6,
  },
  reportButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
  pressed: {
    opacity: 0.86,
  },
});
