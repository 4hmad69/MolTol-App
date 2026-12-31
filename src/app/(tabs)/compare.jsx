import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  FlatList,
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
import { featuredProductNames } from '@/data';
import { fetchHomePriceData, supabase } from '@/lib';
import { formatCurrency } from '@/utils';

const colors = Colors.light;

const FILTER_OPTIONS = [
  { id: 'all', label: 'All products' },
  { id: 'ready', label: 'Usual price ready' },
  { id: 'multi-shop', label: '2+ shops' },
];

export default function CompareScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    selectedArea,
    isAllAreas,
    loading: areaLoading,
    cachedCatalog,
    updateCatalogCache,
  } = useArea();

  const [productSummaries, setProductSummaries] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const latestRequestIdRef = useRef(0);
  const loadedAreaRef = useRef(null);

  const loadCompareData = useCallback(
    async ({ isRefresh = false, useCache = true } = {}) => {
      if (areaLoading) {
        return;
      }

      if (
        useCache &&
        !isRefresh &&
        cachedCatalog &&
        cachedCatalog.areaName === selectedArea &&
        Array.isArray(cachedCatalog.productSummaries)
      ) {
        setProductSummaries(cachedCatalog.productSummaries);
        setErrorMessage(null);
        setLoading(false);
        loadedAreaRef.current = selectedArea;
        return;
      }

      const requestId = latestRequestIdRef.current + 1;
      latestRequestIdRef.current = requestId;
      const areaChanged = loadedAreaRef.current !== selectedArea;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
        if (areaChanged) {
          setProductSummaries([]);
        }
      }
      setErrorMessage(null);

      try {
        const result = await fetchHomePriceData(supabase, {
          areaName: selectedArea,
          featuredProductNames,
        });

        if (latestRequestIdRef.current !== requestId) {
          return;
        }

        if (!result.ok) {
          setProductSummaries([]);
          setErrorMessage(result.errorMessage);
          loadedAreaRef.current = null;
        } else {
          const summaries = result.productSummaries || result.featuredSummaries;
          setProductSummaries(summaries);
          loadedAreaRef.current = selectedArea;
          updateCatalogCache(selectedArea, {
            categories: result.categories,
            featuredSummaries: result.featuredSummaries,
            productSummaries: summaries,
            areaCount: result.areaCount,
          });
        }
      } catch {
        if (latestRequestIdRef.current !== requestId) {
          return;
        }
        setProductSummaries([]);
        setErrorMessage('Could not load prices. Check your internet');
        loadedAreaRef.current = null;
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
    [areaLoading, cachedCatalog, selectedArea, updateCatalogCache]
  );

  useFocusEffect(
    useCallback(() => {
      loadCompareData({ useCache: true });
    }, [loadCompareData])
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const displayedItems = useMemo(() => {
    const filtered = productSummaries.filter((entry) => {
      if (activeFilter === 'ready' && !entry.summary.hasEnoughReports) {
        return false;
      }
      if (activeFilter === 'multi-shop' && entry.summary.shops.length < 2) {
        return false;
      }
      if (normalizedQuery) {
        const nameMatch = entry.product.name
          .toLowerCase()
          .includes(normalizedQuery);
        const categoryMatch = (entry.category?.name || '')
          .toLowerCase()
          .includes(normalizedQuery);
        return nameMatch || categoryMatch;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (b.summary.shops.length !== a.summary.shops.length) {
        return b.summary.shops.length - a.summary.shops.length;
      }
      if (b.summary.validReportCount !== a.summary.validReportCount) {
        return b.summary.validReportCount - a.summary.validReportCount;
      }
      return a.product.name.localeCompare(b.product.name);
    });
  }, [activeFilter, normalizedQuery, productSummaries]);

  const comparableCount = useMemo(
    () =>
      productSummaries.filter((entry) => entry.summary.shops.length >= 2)
        .length,
    [productSummaries]
  );

  const openChooseArea = useCallback(() => {
    router.push({
      pathname: '/choose-area',
      params: { area: selectedArea },
    });
  }, [router, selectedArea]);

  const openItemPrices = useCallback(
    (itemName) => {
      router.push({
        pathname: '/item-prices',
        params: {
          item: itemName,
          area: selectedArea,
        },
      });
    },
    [router, selectedArea]
  );

  const renderCompareCard = useCallback(
    ({ item: { product, category, summary } }) => {
      const shopCount = summary.shops.length;
      const reportCount = summary.validReportCount;
      const hasUsual = summary.hasEnoughReports;
      const cheapestShop = shopCount > 0 ? summary.shops[0] : null;
      const shopText =
        shopCount === 0
          ? 'No shops yet'
          : `${shopCount} shop${shopCount === 1 ? '' : 's'}`;
      const reportText = `${reportCount} report${reportCount === 1 ? '' : 's'}`;

      return (
        <View style={styles.listItemOuter}>
          <Pressable
            style={({ pressed }) => [
              styles.card,
              Shadows?.card,
              pressed && styles.cardPressed,
            ]}
            onPress={() => openItemPrices(product.name)}
            accessibilityRole="button"
            accessibilityLabel={`Compare ${product.name} in ${selectedArea}. ${shopText}, ${reportText}.`}
          >
            <View style={styles.cardTop}>
              <View style={styles.iconBox}>
                <MaterialCommunityIcons
                  name={category?.icon || 'basket-outline'}
                  size={22}
                  color={colors.secondary}
                />
              </View>

              <View style={styles.cardBody}>
                <Text style={styles.productName} numberOfLines={2}>
                  {product.name}
                </Text>
                <Text style={styles.metaText} numberOfLines={1}>
                  {reportText} · {shopText}
                </Text>
              </View>

              <View style={styles.priceCol}>
                {hasUsual ? (
                  <>
                    <Text style={styles.priceLabel}>Usual</Text>
                    <Text style={styles.priceValue}>
                      {formatCurrency(summary.usualPrice)}
                    </Text>
                    <Text style={styles.priceUnit}>
                      /{product.comparisonUnit}
                    </Text>
                  </>
                ) : (
                  <View style={styles.pendingPill}>
                    <Text style={styles.pendingText}>
                      {reportCount === 0 ? 'No data' : `${reportCount}/3 reports`}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.cardFooter}>
              {cheapestShop ? (
                <View style={styles.cheapestPreview}>
                  <Ionicons
                    name="pricetag-outline"
                    size={13}
                    color={colors.secondary}
                  />
                  <Text style={styles.cheapestPreviewText} numberOfLines={1}>
                    Lowest: {formatCurrency(cheapestShop.price)} at{' '}
                    {cheapestShop.name}
                    {isAllAreas && cheapestShop.areaName
                      ? ` (${cheapestShop.areaName})`
                      : ''}
                  </Text>
                </View>
              ) : (
                <Text style={styles.noPriceText}>
                  Tap to view or add a report
                </Text>
              )}

              <View style={styles.compareCue}>
                <Text style={styles.compareCueText}>Compare</Text>
                <Ionicons
                  name="chevron-forward"
                  size={14}
                  color={colors.secondary}
                />
              </View>
            </View>
          </Pressable>
        </View>
      );
    },
    [isAllAreas, openItemPrices, selectedArea]
  );

  const listHeader = useMemo(
    () => (
      <View style={styles.headerMetaWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
          keyboardShouldPersistTaps="handled"
        >
          {FILTER_OPTIONS.map((option) => {
            const isActive = activeFilter === option.id;
            return (
              <Pressable
                key={option.id}
                style={({ pressed }) => [
                  styles.filterChip,
                  isActive && styles.filterChipActive,
                  pressed && styles.pressed,
                ]}
                onPress={() => setActiveFilter(option.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    isActive && styles.filterChipTextActive,
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>
            {displayedItems.length} item{displayedItems.length === 1 ? '' : 's'}
            {' · '}
            {comparableCount} ready to compare
          </Text>
          <Text style={styles.scopeLabel}>
            {isAllAreas ? 'All neighbourhoods' : selectedArea}
          </Text>
        </View>
      </View>
    ),
    [activeFilter, comparableCount, displayedItems.length, isAllAreas, selectedArea]
  );

  const listEmpty = useMemo(
    () => (
      <View style={styles.listItemOuter}>
        <EmptyState
          icon="stats-chart-outline"
          title="No matching items to compare"
          description={
            activeFilter !== 'all' || normalizedQuery
              ? 'Try clearing your filter or searching another grocery item.'
              : `No price comparisons are available yet for ${selectedArea}.`
          }
          actionLabel={
            activeFilter !== 'all' || normalizedQuery
              ? 'Reset filters'
              : undefined
          }
          onAction={
            activeFilter !== 'all' || normalizedQuery
              ? () => {
                  setActiveFilter('all');
                  setSearchQuery('');
                }
              : undefined
          }
        />
      </View>
    ),
    [activeFilter, normalizedQuery, selectedArea]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.headerOuter}>
        <View style={styles.headerInner}>
          <View style={styles.titleRow}>
            <View style={styles.titleCopy}>
              <Text style={styles.headerTitle}>Compare Prices</Text>
              <Text style={styles.headerSubtitle}>
                {isAllAreas
                  ? 'Cheapest shops across all neighbourhoods'
                  : `Sorted lowest first in ${selectedArea}`}
              </Text>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.locationPill,
                isAllAreas && styles.locationPillAll,
                pressed && styles.pressed,
              ]}
              onPress={openChooseArea}
              accessibilityRole="button"
              accessibilityLabel={`Browsing ${selectedArea}. Tap to change area scope.`}
            >
              <Ionicons
                name={isAllAreas ? 'globe-outline' : 'location'}
                size={15}
                color={colors.secondary}
              />
              <Text style={styles.locationPillText} numberOfLines={1}>
                {selectedArea}
              </Text>
              <Ionicons
                name="chevron-down"
                size={15}
                color={colors.secondary}
              />
            </Pressable>
          </View>

          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search a product to compare shops..."
            accessibilityLabel="Search products to compare"
          />
        </View>
      </View>

      {loading || areaLoading ? (
        <View style={styles.centeredWrap}>
          <View style={styles.centeredInner}>
            <LoadingState message="Loading comparisons" />
          </View>
        </View>
      ) : errorMessage && productSummaries.length === 0 ? (
        <View style={styles.centeredWrap}>
          <View style={styles.centeredInner}>
            <ErrorState
              title={errorMessage}
              onRetry={() => loadCompareData({ useCache: false })}
              retryLabel="Try again"
            />
          </View>
        </View>
      ) : (
        <FlatList
          data={displayedItems}
          keyExtractor={(item) => item.product.id}
          renderItem={renderCompareCard}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={listEmpty}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Spacing.four + insets.bottom },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          initialNumToRender={10}
          maxToRenderPerBatch={12}
          windowSize={7}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadCompareData({ isRefresh: true, useCache: false })}
              tintColor={colors.secondary}
              colors={[colors.secondary]}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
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
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    gap: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleCopy: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: -0.4,
  },
  headerSubtitle: {
    fontSize: Typography.caption,
    color: colors.mutedText,
    marginTop: 1,
  },
  locationPill: {
    maxWidth: '46%',
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.lightGreen,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  locationPillAll: {
    borderColor: colors.accent,
  },
  locationPillText: {
    fontSize: Typography.caption,
    fontWeight: '700',
    color: colors.primary,
    flexShrink: 1,
  },
  centeredWrap: {
    flex: 1,
    alignItems: 'center',
  },
  centeredInner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  listContent: {
    flexGrow: 1,
  },
  headerMetaWrap: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingTop: 12,
    paddingBottom: 8,
    gap: 10,
  },
  filterScroll: {
    paddingHorizontal: Spacing.three,
    gap: 8,
  },
  filterChip: {
    minHeight: TouchTarget.min - 4,
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: Typography.caption,
    fontWeight: '700',
    color: colors.text,
  },
  filterChipTextActive: {
    color: colors.white,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: Spacing.three,
  },
  summaryText: {
    fontSize: Typography.caption,
    fontWeight: '600',
    color: colors.mutedText,
    ...Typography.tabularNums,
  },
  scopeLabel: {
    fontSize: Typography.caption,
    fontWeight: '700',
    color: colors.secondary,
  },
  listItemOuter: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    marginBottom: 10,
  },
  card: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.lg,
    padding: 13,
    gap: 10,
  },
  cardPressed: {
    backgroundColor: colors.lightGreen,
    borderColor: colors.accent,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  productName: {
    fontSize: Typography.body,
    fontWeight: '700',
    color: colors.primary,
    lineHeight: 19,
  },
  metaText: {
    fontSize: Typography.caption,
    color: colors.mutedText,
    ...Typography.tabularNums,
  },
  priceCol: {
    alignItems: 'flex-end',
    flexShrink: 0,
  },
  priceLabel: {
    fontSize: 11,
    color: colors.mutedText,
  },
  priceValue: {
    fontSize: Typography.price,
    fontWeight: '800',
    color: colors.secondary,
    ...Typography.tabularNums,
  },
  priceUnit: {
    fontSize: 11,
    color: colors.mutedText,
  },
  pendingPill: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  pendingText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.mutedText,
    ...Typography.tabularNums,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 9,
  },
  cheapestPreview: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  cheapestPreviewText: {
    flex: 1,
    fontSize: Typography.caption,
    fontWeight: '600',
    color: colors.text,
  },
  noPriceText: {
    flex: 1,
    fontSize: Typography.caption,
    color: colors.mutedText,
  },
  compareCue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    flexShrink: 0,
  },
  compareCueText: {
    fontSize: Typography.caption,
    fontWeight: '700',
    color: colors.secondary,
  },
  pressed: {
    opacity: 0.85,
  },
});
