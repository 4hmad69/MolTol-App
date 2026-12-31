import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import SearchBar from "@/components/SearchBar";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateCard";
import {
  Colors,
  MaxContentWidth,
  Radii,
  Shadows,
  Spacing,
} from "@/constants/theme";
import { defaultArea, featuredProductNames, getSingleParam } from "@/data";
import { fetchHomePriceData, supabase } from "@/lib";
import { formatCurrency } from "@/utils";

const colors = Colors.light;
const ALL_CATEGORIES_ID = "all";

export default function HomeScreen() {
  const router = useRouter();
  const { area } = useLocalSearchParams();
  const areaParam = getSingleParam(area);
  const [selectedArea, setSelectedArea] = useState(
    areaParam || defaultArea.name,
  );
  const activeArea = areaParam || selectedArea;
  const [categories, setCategories] = useState([]);
  const [featuredSummaries, setFeaturedSummaries] = useState([]);
  const [productSummaries, setProductSummaries] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] =
    useState(ALL_CATEGORIES_ID);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const latestRequestIdRef = useRef(0);

  useEffect(() => {
    if (areaParam) {
      setSelectedArea(areaParam);
    }
  }, [areaParam]);

  const loadHomeData = useCallback(
    async ({ isRefresh = false } = {}) => {
      const requestId = latestRequestIdRef.current + 1;
      latestRequestIdRef.current = requestId;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
        setFeaturedSummaries([]);
        setProductSummaries([]);
      }
      setErrorMessage(null);

      try {
        const result = await fetchHomePriceData(supabase, {
          areaName: activeArea,
          featuredProductNames,
        });

        if (latestRequestIdRef.current !== requestId) {
          return;
        }

        if (!result.ok) {
          setCategories([]);
          setFeaturedSummaries([]);
          setProductSummaries([]);
          setErrorMessage(result.errorMessage);
        } else {
          setCategories(result.categories);
          setFeaturedSummaries(result.featuredSummaries);
          setProductSummaries(
            result.productSummaries || result.featuredSummaries,
          );
        }
      } catch {
        if (latestRequestIdRef.current !== requestId) {
          return;
        }
        setCategories([]);
        setFeaturedSummaries([]);
        setProductSummaries([]);
        setErrorMessage("Could not load prices. Check your internet");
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
    [activeArea],
  );

  useFocusEffect(
    useCallback(() => {
      loadHomeData();
    }, [loadHomeData]),
  );

  const selectedCategory = useMemo(
    () =>
      selectedCategoryId === ALL_CATEGORIES_ID
        ? null
        : categories.find((cat) => cat.id === selectedCategoryId) || null,
    [categories, selectedCategoryId],
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isFiltering =
    selectedCategoryId !== ALL_CATEGORIES_ID || normalizedQuery.length > 0;

  const displayedProducts = useMemo(() => {
    const baseList = isFiltering ? productSummaries : featuredSummaries;

    return baseList.filter((entry) => {
      if (
        selectedCategoryId !== ALL_CATEGORIES_ID &&
        entry.product.categoryId !== selectedCategoryId
      ) {
        return false;
      }

      if (normalizedQuery.length > 0) {
        const productName = entry.product.name.toLowerCase();
        const categoryName = (entry.category?.name || "").toLowerCase();
        return (
          productName.includes(normalizedQuery) ||
          categoryName.includes(normalizedQuery)
        );
      }

      return true;
    });
  }, [
    featuredSummaries,
    isFiltering,
    normalizedQuery,
    productSummaries,
    selectedCategoryId,
  ]);

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategoryId(ALL_CATEGORIES_ID);
  };

  const openChooseArea = () => {
    router.push({
      pathname: "/choose-area",
      params: { area: activeArea },
    });
  };

  const openItemPrices = (itemName) => {
    router.push({
      pathname: "/item-prices",
      params: {
        item: itemName,
        area: activeArea,
      },
    });
  };

  const openReportPrice = () => {
    router.push({
      pathname: "/report-price",
      params: {
        area: activeArea,
      },
    });
  };

  const sectionTitle = selectedCategory
    ? selectedCategory.name
    : normalizedQuery.length > 0
      ? "Search Results"
      : "Everyday Staples";

  const sectionSubtitle = selectedCategory
    ? `Showing prices in ${activeArea}`
    : normalizedQuery.length > 0
      ? `${displayedProducts.length} match${displayedProducts.length === 1 ? "" : "es"} in ${activeArea}`
      : `Usual local prices in ${activeArea}`;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadHomeData({ isRefresh: true })}
            tintColor={colors.secondary}
            colors={[colors.secondary]}
          />
        }
      >
        <View style={styles.headerOuter}>
          <View style={styles.headerInner}>
            <View style={styles.brandRow}>
              <View>
                <Text style={styles.logo}>
                  MolTol<Text style={styles.brandDot}>.</Text>
                </Text>
                <Text style={styles.headerSubtitle}>
                  Neighbourhood grocery prices
                </Text>
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.locationPill,
                  pressed && styles.pressed,
                ]}
                onPress={openChooseArea}
                accessibilityRole="button"
                accessibilityLabel={`Selected area ${activeArea}. Tap to change area.`}
              >
                <Ionicons name="location" size={16} color={colors.secondary} />
                <Text style={styles.locationPillText} numberOfLines={1}>
                  {activeArea}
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
              placeholder="Search atta, sugar, milk, oil..."
              accessibilityLabel="Search grocery products"
            />
          </View>
        </View>

        {loading ? (
          <View style={styles.section}>
            <LoadingState message="Loading prices" />
          </View>
        ) : errorMessage ? (
          <View style={styles.section}>
            <ErrorState
              title={errorMessage}
              onRetry={() => loadHomeData()}
              retryLabel="Try again"
            />
          </View>
        ) : (
          <>
            <View style={styles.chipsSection}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsScroll}
                keyboardShouldPersistTaps="handled"
              >
                <Pressable
                  style={({ pressed }) => [
                    styles.filterChip,
                    selectedCategoryId === ALL_CATEGORIES_ID &&
                      styles.filterChipActive,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => setSelectedCategoryId(ALL_CATEGORIES_ID)}
                >
                  <Ionicons
                    name="grid-outline"
                    size={15}
                    color={
                      selectedCategoryId === ALL_CATEGORIES_ID
                        ? colors.white
                        : colors.secondary
                    }
                  />
                  <Text
                    style={[
                      styles.filterChipText,
                      selectedCategoryId === ALL_CATEGORIES_ID &&
                        styles.filterChipTextActive,
                    ]}
                  >
                    All
                  </Text>
                </Pressable>

                {categories.map((category) => {
                  const isActive = selectedCategoryId === category.id;
                  return (
                    <Pressable
                      key={category.id}
                      style={({ pressed }) => [
                        styles.filterChip,
                        isActive && styles.filterChipActive,
                        pressed && styles.pressed,
                      ]}
                      onPress={() => setSelectedCategoryId(category.id)}
                    >
                      <MaterialCommunityIcons
                        name={category.icon || "basket-outline"}
                        size={16}
                        color={isActive ? colors.white : colors.secondary}
                      />
                      <Text
                        style={[
                          styles.filterChipText,
                          isActive && styles.filterChipTextActive,
                        ]}
                      >
                        {category.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.section}>
              <Pressable
                style={({ pressed }) => [
                  styles.reportBanner,
                  Shadows?.elevated,
                  pressed && styles.pressed,
                ]}
                onPress={openReportPrice}
                accessibilityRole="button"
              >
                <View style={styles.reportBannerIcon}>
                  <Ionicons
                    name="pricetag-outline"
                    size={21}
                    color={colors.primary}
                  />
                </View>

                <View style={styles.reportBannerCopy}>
                  <Text style={styles.reportBannerTitle}>
                    Bought groceries today?
                  </Text>
                  <Text style={styles.reportBannerSubtitle}>
                    Share a shop price in {activeArea}
                  </Text>
                </View>

                <View style={styles.reportBannerAction}>
                  <Ionicons name="add" size={16} color={colors.primary} />
                  <Text style={styles.reportBannerActionText}>Report</Text>
                </View>
              </Pressable>
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionHeaderText}>
                  <Text style={styles.sectionTitle}>{sectionTitle}</Text>
                  <Text style={styles.sectionSubtitle}>{sectionSubtitle}</Text>
                </View>

                {isFiltering ? (
                  <Pressable
                    onPress={clearFilters}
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
                ) : (
                  <Text style={styles.catalogCountText}>
                    {productSummaries.length} items
                  </Text>
                )}
              </View>

              {displayedProducts.length > 0 ? (
                <View style={styles.productList}>
                  {displayedProducts.map(({ product, category, summary }) => {
                    const hasPrice = summary.hasEnoughReports;
                    const countLabel = `${summary.validReportCount} report${summary.validReportCount === 1 ? "" : "s"}`;

                    return (
                      <Pressable
                        key={product.id}
                        style={({ pressed }) => [
                          styles.productCard,
                          Shadows?.card,
                          pressed && styles.productCardPressed,
                        ]}
                        onPress={() => openItemPrices(product.name)}
                        accessibilityRole="button"
                      >
                        <View style={styles.productIconBox}>
                          <MaterialCommunityIcons
                            name={category?.icon || "basket-outline"}
                            size={24}
                            color={colors.secondary}
                          />
                        </View>

                        <View style={styles.productBody}>
                          <Text style={styles.productName} numberOfLines={2}>
                            {product.name}
                          </Text>
                          <Text style={styles.productMeta} numberOfLines={1}>
                            {category?.name ? `${category.name} · ` : ""}
                            {product.unit}
                          </Text>

                          <View style={styles.reportPill}>
                            <Ionicons
                              name="document-text-outline"
                              size={11}
                              color={colors.secondary}
                            />
                            <Text style={styles.reportPillText}>
                              {countLabel}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.priceColumn}>
                          {hasPrice ? (
                            <>
                              <Text style={styles.priceLabel}>Usual price</Text>
                              <Text style={styles.priceValue}>
                                {formatCurrency(summary.usualPrice)}
                              </Text>
                              <Text style={styles.priceUnit}>
                                per {product.comparisonUnit}
                              </Text>
                            </>
                          ) : (
                            <View style={styles.insufficientBadge}>
                              <Text style={styles.insufficientText}>
                                Not enough
                              </Text>
                              <Text style={styles.insufficientText}>
                                reports yet
                              </Text>
                            </View>
                          )}
                        </View>

                        <Ionicons
                          name="chevron-forward"
                          size={17}
                          color={colors.muted}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <EmptyState
                  icon={isFiltering ? "search-outline" : "basket-outline"}
                  title={
                    isFiltering
                      ? "No matching products"
                      : "No grocery items found"
                  }
                  description={
                    isFiltering
                      ? "Try a different product name or switch back to All categories."
                      : `No grocery items are available right now for ${activeArea}.`
                  }
                  actionLabel={isFiltering ? "Clear filters" : undefined}
                  onAction={isFiltering ? clearFilters : undefined}
                />
              )}

              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  Shadows?.card,
                  pressed && styles.pressed,
                ]}
                onPress={openReportPrice}
              >
                <Ionicons
                  name="add-circle-outline"
                  size={19}
                  color={colors.white}
                />
                <Text style={styles.primaryButtonText}>Report a Price</Text>
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    alignItems: "center",
    paddingBottom: Spacing.five,
  },
  headerOuter: {
    width: "100%",
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: "center",
  },
  headerInner: {
    width: "100%",
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: 14,
    gap: 14,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  logo: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.primary,
    letterSpacing: -0.8,
  },
  brandDot: {
    color: colors.accent,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 1,
  },
  locationPill: {
    maxWidth: "56%",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.lightGreen,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.pill,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  locationPillText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
    flexShrink: 1,
  },
  chipsSection: {
    width: "100%",
    maxWidth: MaxContentWidth,
    paddingTop: 14,
  },
  chipsScroll: {
    paddingHorizontal: Spacing.three,
    gap: 8,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.pill,
    paddingVertical: 8,
    paddingHorizontal: 13,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.text,
  },
  filterChipTextActive: {
    color: colors.white,
    fontWeight: "700",
  },
  section: {
    width: "100%",
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  reportBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.primary,
    borderRadius: Radii.lg,
    paddingVertical: 14,
    paddingHorizontal: 15,
  },
  reportBannerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.lightGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  reportBannerCopy: {
    flex: 1,
  },
  reportBannerTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.white,
  },
  reportBannerSubtitle: {
    fontSize: 12,
    color: colors.lightGreen,
    marginTop: 2,
  },
  reportBannerAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: colors.accent,
    borderRadius: Radii.pill,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  reportBannerActionText: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.primary,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 12,
  },
  sectionHeaderText: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.primary,
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  catalogCountText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.muted,
    paddingBottom: 2,
  },
  resetChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: colors.lightGreen,
    borderRadius: Radii.pill,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  resetChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary,
  },
  productList: {
    gap: 10,
  },
  productCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.lg,
    padding: 13,
  },
  productCardPressed: {
    backgroundColor: colors.lightGreen,
    borderColor: colors.accent,
  },
  productIconBox: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: colors.lightGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  productBody: {
    flex: 1,
    minWidth: 0,
  },
  productName: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.primary,
    lineHeight: 19,
  },
  productMeta: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
  },
  reportPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.background,
    borderRadius: Radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 6,
  },
  reportPillText: {
    fontSize: 10,
    fontWeight: "600",
    color: colors.secondary,
  },
  priceColumn: {
    alignItems: "flex-end",
    marginLeft: 4,
  },
  priceLabel: {
    fontSize: 10,
    color: colors.muted,
  },
  priceValue: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.secondary,
    marginTop: 2,
  },
  priceUnit: {
    fontSize: 10,
    color: colors.muted,
    marginTop: 1,
  },
  insufficientBadge: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 5,
    alignItems: "center",
  },
  insufficientText: {
    fontSize: 10,
    fontWeight: "600",
    color: colors.muted,
    lineHeight: 13,
  },
  primaryButton: {
    backgroundColor: colors.secondary,
    minHeight: 50,
    paddingHorizontal: 22,
    borderRadius: Radii.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: Spacing.four,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.86,
  },
});
