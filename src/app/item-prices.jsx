
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, MaxContentWidth, Spacing } from '@/constants/theme';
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
  const sortedShops = priceSummary?.shops || [];
  const reportCount = priceSummary?.validReportCount || 0;
  const excludedOutlierCount = priceSummary?.excludedOutlierCount || 0;
  const usualPrice = priceSummary?.usualPrice ?? null;
  const hasEnoughReports = Boolean(priceSummary?.hasEnoughReports);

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
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={23} color={colors.primary} />
          </Pressable>

          <Text style={styles.headerTitle}>Item Prices</Text>

          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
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
            <View style={styles.stateContainer}>
              <ActivityIndicator size="large" color={colors.secondary} />
              <Text style={styles.stateText}>Loading prices</Text>
            </View>
          ) : errorMessage ? (
            <View style={styles.errorCard}>
              <Ionicons
                name="cloud-offline-outline"
                size={28}
                color={colors.dangerText}
              />
              <Text style={styles.errorTitle}>{errorMessage}</Text>
              <Pressable
                style={styles.retryButton}
                onPress={() => loadItemPrices()}
              >
                <Text style={styles.retryButtonText}>Try again</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <View style={styles.productHeading}>
                <View style={styles.productIcon}>
                  <Ionicons
                    name="basket-outline"
                    size={30}
                    color={colors.secondary}
                  />
                </View>

                <Text style={styles.productName}>{productName}</Text>

                <Text style={styles.productUnit}>Price per {unitLabel}</Text>

                <View style={styles.areaBadge}>
                  <Ionicons
                    name="location-outline"
                    size={15}
                    color={colors.secondary}
                  />
                  <Text style={styles.areaBadgeText}>{currentAreaName}</Text>
                </View>
              </View>

              <View style={styles.usualPriceCard}>
                <Text style={styles.usualPriceLabel}>Usual Price</Text>

                {hasEnoughReports ? (
                  <>
                    <Text style={styles.usualPrice}>
                      {formatPrice(usualPrice)}
                    </Text>
                    <Text style={styles.usualPriceUnit}>per {unitLabel}</Text>
                  </>
                ) : (
                  <Text style={styles.notEnoughText}>
                    Not enough reports yet
                  </Text>
                )}

                <View style={styles.reportCountRow}>
                  <Ionicons
                    name="document-text-outline"
                    size={16}
                    color={colors.textSecondary}
                  />
                  <Text style={styles.reportCountText}>
                    Based on {reportCount} report{reportCount === 1 ? '' : 's'}
                  </Text>
                </View>

                {excludedOutlierCount > 0 && (
                  <Text style={styles.outlierNote}>
                    {excludedOutlierCount} extreme price
                    {excludedOutlierCount === 1 ? '' : 's'} left out
                  </Text>
                )}
              </View>

              <View style={styles.shopSection}>
                <View style={styles.sectionHeading}>
                  <View>
                    <Text style={styles.sectionTitle}>Compare Shops</Text>
                    <Text style={styles.sectionSubtitle}>
                      Latest prices, cheapest first
                    </Text>
                  </View>
                </View>

                {sortedShops.length > 0 ? (
                  sortedShops.map((shop) => {
                    const flagged = isAboveUsualPrice(shop);

                    return (
                      <View key={shop.id || shop.name} style={styles.shopCard}>
                        <View style={styles.shopTop}>
                          <View style={styles.shopIcon}>
                            <Ionicons
                              name="storefront-outline"
                              size={23}
                              color={colors.secondary}
                            />
                          </View>

                          <View style={styles.shopDetails}>
                            <Text style={styles.shopName}>{shop.name}</Text>
                            <Text style={styles.shopReportCount}>
                              {shop.recentReports} recent report
                              {shop.recentReports === 1 ? '' : 's'}
                            </Text>
                          </View>

                          <View style={styles.shopPriceContainer}>
                            <Text style={styles.shopPrice}>
                              {formatPrice(shop.price)}
                            </Text>
                            <Text style={styles.shopPriceUnit}>
                              per {unitLabel}
                            </Text>
                          </View>
                        </View>

                        {flagged && (
                          <View style={styles.warningLabel}>
                            <Ionicons
                              name="alert-circle-outline"
                              size={15}
                              color={colors.dangerText}
                            />
                            <Text style={styles.warningText}>
                              Above usual price
                            </Text>
                          </View>
                        )}
                      </View>
                    );
                  })
                ) : (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyTitle}>
                      No reports yet for this item in this area
                    </Text>
                  </View>
                )}
              </View>

              <Pressable
                style={styles.reportButton}
                onPress={handleReportPrice}
              >
                <Ionicons
                  name="add-circle-outline"
                  size={20}
                  color={colors.white}
                />
                <Text style={styles.reportButtonText}>Report a Price</Text>
              </Pressable>
            </>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    alignItems: 'stretch',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    backgroundColor: colors.white,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: colors.lightBlue,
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
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.five,
  },
  productHeading: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignItems: 'center',
    marginBottom: Spacing.four,
  },
  productIcon: {
    width: 65,
    height: 65,
    borderRadius: 19,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  productName: {
    fontSize: 23,
    fontWeight: '800',
    color: colors.primary,
    textAlign: 'center',
  },
  productUnit: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 5,
  },
  areaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.lightBlue,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 12,
  },
  areaBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.secondary,
  },
  usualPriceCard: {
    width: '100%',
    maxWidth: MaxContentWidth,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: Spacing.four,
    alignItems: 'center',
  },
  usualPriceLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  usualPrice: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.secondary,
    marginTop: 10,
  },
  usualPriceUnit: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 3,
  },
  notEnoughText: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.muted,
    textAlign: 'center',
    marginTop: 17,
  },
  reportCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 15,
  },
  reportCountText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  outlierNote: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 6,
  },
  shopSection: {
    width: '100%',
    maxWidth: MaxContentWidth,
    marginTop: Spacing.four,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.three,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primary,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
  shopCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 11,
  },
  shopTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shopIcon: {
    width: 43,
    height: 43,
    borderRadius: 11,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  shopDetails: {
    flex: 1,
  },
  shopName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  shopReportCount: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 5,
  },
  shopPriceContainer: {
    alignItems: 'flex-end',
    marginLeft: 5,
  },
  shopPrice: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.secondary,
  },
  shopPriceUnit: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 4,
  },
  warningLabel: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.dangerBg,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 6,
    marginTop: 11,
  },
  warningText: {
    color: colors.dangerText,
    fontSize: 10,
    fontWeight: '700',
  },
  emptyState: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: Spacing.four,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  reportButton: {
    width: '100%',
    maxWidth: MaxContentWidth,
    backgroundColor: colors.secondary,
    borderRadius: 9,
    minHeight: 49,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: Spacing.four,
  },
  reportButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
  stateContainer: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingVertical: Spacing.six,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  stateText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  errorCard: {
    width: '100%',
    maxWidth: MaxContentWidth,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: Spacing.four,
    alignItems: 'center',
    gap: 12,
    marginTop: Spacing.three,
  },
  errorTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.dangerText,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: colors.secondary,
    borderRadius: 9,
    paddingVertical: 11,
    paddingHorizontal: 22,
  },
  retryButtonText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700',
  },
});
