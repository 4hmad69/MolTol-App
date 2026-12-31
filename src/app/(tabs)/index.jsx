import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import SearchBar from "@/components/SearchBar";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateCard";
import {
  Colors,
  MaxContentWidth,
  Radii,
  Shadows,
  Spacing,
  TouchTarget,
  Typography,
} from "@/constants/theme";
import { useAuth } from "@/contexts/AuthContext";
import { defaultArea, featuredProductNames, getSingleParam } from "@/data";
import { fetchHomePriceData, supabase } from "@/lib";
import { formatCurrency } from "@/utils";

const colors = Colors.light;
const ALL_CATEGORIES_ID = "all";

const STAPLE_CATEGORY_ORDER = [
  "atta-chawal-and-grains",
  "cooking-oil-and-ghee",
  "sugar-gur-and-sweeteners",
  "fresh-vegetables",
  "dairy-and-eggs",
  "meat-chicken-and-fish",
  "daalain-and-pulses",
  "fresh-fruits",
  "masalay-and-spices",
  "chai-coffee-and-beverages",
  "bakery-biscuits-and-snacks",
  "household-and-cleaning",
  "personal-care",
  "frozen-and-packaged-foods",
  "dry-fruits-and-nuts",
];

const categoryPriorityMap = new Map(
  STAPLE_CATEGORY_ORDER.map((slug, index) => [slug, index]),
);

function sortCategoriesByUsefulness(list) {
  return [...list].sort((a, b) => {
    const rankA = categoryPriorityMap.has(a.slug)
      ? categoryPriorityMap.get(a.slug)
      : Number.MAX_SAFE_INTEGER;
    const rankB = categoryPriorityMap.has(b.slug)
      ? categoryPriorityMap.get(b.slug)
      : Number.MAX_SAFE_INTEGER;
    if (rankA !== rankB) {
      return rankA - rankB;
    }
    return String(a.name || "").localeCompare(String(b.name || ""));
  });
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    user,
    isAuthenticated,
    isAnonymous,
    loading: authLoading,
    signOut,
  } = useAuth();
  const { area } = useLocalSearchParams();
  const areaParam = getSingleParam(area);
  const [signingOut, setSigningOut] = useState(false);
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
  const [canScrollChipsRight, setCanScrollChipsRight] = useState(false);

  const latestRequestIdRef = useRef(0);
  const loadedAreaRef = useRef(null);
  const chipsMetricsRef = useRef({ layoutWidth: 0, contentWidth: 0, offsetX: 0 });

  useEffect(() => {
    if (areaParam) {
      setSelectedArea(areaParam);
    }
  }, [areaParam]);

  const updateChipScrollCue = useCallback(() => {
    const { layoutWidth, contentWidth, offsetX } = chipsMetricsRef.current;
    const remaining = contentWidth - layoutWidth - offsetX;
    setCanScrollChipsRight(contentWidth > layoutWidth + 4 && remaining > 8);
  }, []);

  const loadHomeData = useCallback(
    async ({ isRefresh = false, isBackground = false } = {}) => {
      const requestId = latestRequestIdRef.current + 1;
      latestRequestIdRef.current = requestId;

      const areaChanged = loadedAreaRef.current !== activeArea;

      if (isRefresh) {
        setRefreshing(true);
      } else if (areaChanged || !isBackground) {
        setLoading(true);
        if (areaChanged) {
          setFeaturedSummaries([]);
          setProductSummaries([]);
        }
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
          if (areaChanged || !isBackground) {
            setCategories([]);
            setFeaturedSummaries([]);
            setProductSummaries([]);
          }
          setErrorMessage(result.errorMessage);
          loadedAreaRef.current = null;
        } else {
          setCategories(sortCategoriesByUsefulness(result.categories));
          setFeaturedSummaries(result.featuredSummaries);
          setProductSummaries(
            result.productSummaries || result.featuredSummaries,
          );
          loadedAreaRef.current = activeArea;
        }
      } catch {
        if (latestRequestIdRef.current !== requestId) {
          return;
        }
        if (areaChanged || !isBackground) {
          setCategories([]);
          setFeaturedSummaries([]);
          setProductSummaries([]);
        }
        setErrorMessage("Could not load prices. Check your internet");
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
    [activeArea],
  );

  useFocusEffect(
    useCallback(() => {
      const hasLoadedSameArea = loadedAreaRef.current === activeArea;
      loadHomeData({ isBackground: hasLoadedSameArea });
    }, [activeArea, loadHomeData]),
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

  const clearFilters = useCallback(() => {
    setSearchQuery("");
    setSelectedCategoryId(ALL_CATEGORIES_ID);
  }, []);

  const openChooseArea = useCallback(() => {
    router.push({
      pathname: "/choose-area",
      params: { area: activeArea },
    });
  }, [activeArea, router]);

  const openItemPrices = useCallback(
    (itemName) => {
      router.push({
        pathname: "/item-prices",
        params: {
          item: itemName,
          area: activeArea,
        },
      });
    },
    [activeArea, router],
  );

  const openReportPrice = useCallback(() => {
    router.push({
      pathname: "/report-price",
      params: {
        area: activeArea,
      },
    });
  }, [activeArea, router]);

  const openLogin = useCallback(() => {
    router.push({
      pathname: "/login",
      params: {
        redirect: "/",
        area: activeArea,
      },
    });
  }, [activeArea, router]);

  const handleLogout = useCallback(async () => {
    if (signingOut) {
      return;
    }
    setSigningOut(true);
    try {
      const result = await signOut();
      if (!result.ok) {
        Alert.alert(
          "Could not log out",
          result.errorMessage || "Please try again.",
        );
      }
    } finally {
      setSigningOut(false);
    }
  }, [signOut, signingOut]);

  const sectionTitle = selectedCategory
    ? selectedCategory.name
    : normalizedQuery.length > 0
      ? "Search Results"
      : "Everyday Staples";

  const sectionSubtitle = selectedCategory
    ? `${displayedProducts.length} item${displayedProducts.length === 1 ? "" : "s"} in ${activeArea}`
    : normalizedQuery.length > 0
      ? `${displayedProducts.length} match${displayedProducts.length === 1 ? "" : "es"} in ${activeArea}`
      : `${featuredSummaries.length} featured staples · ${productSummaries.length} products available`;

  const renderProductCard = useCallback(
    ({ item: { product, category, summary } }) => {
      const hasPrice = summary.hasEnoughReports;
      const reportCount = summary.validReportCount;
      const countText = `${reportCount} report${reportCount === 1 ? "" : "s"}`;
      const pendingText =
        reportCount === 0
          ? "No reports yet"
          : `${reportCount} of 3 reports`;

      const accessibilitySummary = hasPrice
        ? `${product.name}, ${product.unit}, usual price ${formatCurrency(summary.usualPrice)} per ${product.comparisonUnit}, ${countText}`
        : `${product.name}, ${product.unit}, ${pendingText}`;

      return (
        <View style={styles.listItemOuter}>
          <Pressable
            style={({ pressed }) => [
              styles.productCard,
              Shadows?.card,
              pressed && styles.productCardPressed,
            ]}
            onPress={() => openItemPrices(product.name)}
            accessibilityRole="button"
            accessibilityLabel={accessibilitySummary}
          >
            <View style={styles.productIconBox}>
              <MaterialCommunityIcons
                name={category?.icon || "basket-outline"}
                size={23}
                color={colors.secondary}
              />
            </View>

            <View style={styles.productBody}>
              <Text style={styles.productName} numberOfLines={2}>
                {product.name}
              </Text>

              <View style={styles.metaLine}>
                {category?.name ? (
                  <>
                    <Text style={styles.productCategory} numberOfLines={1}>
                      {category.name}
                    </Text>
                    <Text style={styles.metaDot}>·</Text>
                  </>
                ) : null}
                <Text style={styles.productUnit}>{product.unit}</Text>
              </View>

              {hasPrice ? (
                <Text style={styles.reportMetaText}>{countText}</Text>
              ) : null}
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
                  <Text style={styles.insufficientText}>{pendingText}</Text>
                </View>
              )}
            </View>

            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.mutedText}
            />
          </Pressable>
        </View>
      );
    },
    [openItemPrices],
  );

  const listHeader = useMemo(
    () => (
      <View style={styles.listHeaderWrap}>
        <View style={styles.chipsSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsScroll}
            keyboardShouldPersistTaps="handled"
            scrollEventThrottle={16}
            onLayout={(event) => {
              chipsMetricsRef.current.layoutWidth =
                event.nativeEvent.layout.width;
              updateChipScrollCue();
            }}
            onContentSizeChange={(contentWidth) => {
              chipsMetricsRef.current.contentWidth = contentWidth;
              updateChipScrollCue();
            }}
            onScroll={(event) => {
              chipsMetricsRef.current.offsetX =
                event.nativeEvent.contentOffset.x;
              updateChipScrollCue();
            }}
          >
            <Pressable
              style={({ pressed }) => [
                styles.filterChip,
                selectedCategoryId === ALL_CATEGORIES_ID &&
                  styles.filterChipActive,
                pressed && styles.pressed,
              ]}
              onPress={() => setSelectedCategoryId(ALL_CATEGORIES_ID)}
              accessibilityRole="button"
              accessibilityState={{
                selected: selectedCategoryId === ALL_CATEGORIES_ID,
              }}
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
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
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

          {canScrollChipsRight ? (
            <View
              style={styles.chipsScrollHint}
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <Ionicons
                name="chevron-forward"
                size={15}
                color={colors.primary}
              />
            </View>
          ) : null}
        </View>

        <View style={styles.sectionBlock}>
          <Pressable
            style={({ pressed }) => [
              styles.reportBanner,
              Shadows?.elevated,
              pressed && styles.pressed,
            ]}
            onPress={openReportPrice}
            accessibilityRole="button"
            accessibilityLabel={`Report a grocery price in ${activeArea}`}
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

        <View style={styles.sectionHeaderBlock}>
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
              accessibilityRole="button"
              accessibilityLabel="Reset search and category filters"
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
      </View>
    ),
    [
      activeArea,
      canScrollChipsRight,
      categories,
      clearFilters,
      isFiltering,
      openReportPrice,
      sectionSubtitle,
      sectionTitle,
      selectedCategoryId,
      updateChipScrollCue,
    ],
  );

  const listEmpty = useMemo(
    () => (
      <View style={styles.listItemOuter}>
        <EmptyState
          icon={isFiltering ? "search-outline" : "basket-outline"}
          title={
            isFiltering ? "No matching products" : "No grocery items found"
          }
          description={
            isFiltering
              ? "Try a different product name or switch back to All categories."
              : `No grocery items are available right now for ${activeArea}.`
          }
          actionLabel={isFiltering ? "Clear filters" : undefined}
          onAction={isFiltering ? clearFilters : undefined}
        />
      </View>
    ),
    [activeArea, clearFilters, isFiltering],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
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
                size={16}
                color={colors.secondary}
              />
            </Pressable>
          </View>

          {!authLoading ? (
            <View style={styles.accountRow}>
              <View style={styles.accountIdentity}>
                <Ionicons
                  name={
                    isAuthenticated
                      ? "checkmark-circle"
                      : "person-circle-outline"
                  }
                  size={17}
                  color={colors.secondary}
                />
                <Text style={styles.accountText} numberOfLines={1}>
                  {isAuthenticated
                    ? user?.email || "Signed in"
                    : isAnonymous
                      ? "Guest session · Log in to report"
                      : "Log in to report local prices"}
                </Text>
              </View>

              {isAuthenticated ? (
                <Pressable
                  style={({ pressed }) => [
                    styles.authPill,
                    styles.logoutPill,
                    signingOut && styles.authPillDisabled,
                    pressed && styles.pressed,
                  ]}
                  onPress={handleLogout}
                  disabled={signingOut}
                  accessibilityRole="button"
                  accessibilityLabel="Log out"
                >
                  {signingOut ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <>
                      <Ionicons
                        name="log-out-outline"
                        size={15}
                        color={colors.primary}
                      />
                      <Text style={styles.logoutPillText}>Log out</Text>
                    </>
                  )}
                </Pressable>
              ) : (
                <Pressable
                  style={({ pressed }) => [
                    styles.authPill,
                    styles.loginPill,
                    pressed && styles.pressed,
                  ]}
                  onPress={openLogin}
                  accessibilityRole="button"
                  accessibilityLabel="Log in to MolTol"
                >
                  <Ionicons
                    name="log-in-outline"
                    size={15}
                    color={colors.white}
                  />
                  <Text style={styles.loginPillText}>Log in</Text>
                </Pressable>
              )}
            </View>
          ) : null}

          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search atta, sugar, milk, oil..."
            accessibilityLabel="Search grocery products"
          />
        </View>
      </View>

      {loading ? (
        <View style={styles.centeredWrap}>
          <View style={styles.centeredInner}>
            <LoadingState message="Loading prices" />
          </View>
        </View>
      ) : errorMessage && productSummaries.length === 0 ? (
        <View style={styles.centeredWrap}>
          <View style={styles.centeredInner}>
            <ErrorState
              title={errorMessage}
              onRetry={() => loadHomeData()}
              retryLabel="Try again"
            />
          </View>
        </View>
      ) : (
        <FlatList
          data={displayedProducts}
          keyExtractor={(item) => item.product.id}
          renderItem={renderProductCard}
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
              onRefresh={() => loadHomeData({ isRefresh: true })}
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
    paddingTop: Spacing.two + 4,
    paddingBottom: Spacing.two + 4,
    gap: Spacing.two + 4,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.two + 4,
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
    fontSize: Typography.caption,
    color: colors.mutedText,
    marginTop: Spacing.half,
  },
  locationPill: {
    minHeight: TouchTarget.min,
    maxWidth: "56%",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.lightGreen,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.pill,
    paddingVertical: Spacing.two,
    paddingHorizontal: 13,
  },
  locationPillText: {
    fontSize: Typography.subtitle,
    fontWeight: "700",
    color: colors.primary,
    flexShrink: 1,
  },
  accountRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.two,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.pill,
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 3,
  },
  accountIdentity: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  accountText: {
    flex: 1,
    fontSize: Typography.caption,
    fontWeight: "600",
    color: colors.primary,
  },
  authPill: {
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    borderRadius: Radii.pill,
    paddingHorizontal: 13,
    paddingVertical: 6,
  },
  loginPill: {
    backgroundColor: colors.secondary,
  },
  loginPillText: {
    fontSize: Typography.caption,
    fontWeight: "700",
    color: colors.white,
  },
  logoutPill: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  logoutPillText: {
    fontSize: Typography.caption,
    fontWeight: "700",
    color: colors.primary,
  },
  authPillDisabled: {
    opacity: 0.7,
  },
  centeredWrap: {
    flex: 1,
    alignItems: "center",
  },
  centeredInner: {
    width: "100%",
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  listContent: {
    flexGrow: 1,
  },
  listHeaderWrap: {
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
  },
  chipsSection: {
    position: "relative",
    width: "100%",
    paddingTop: Spacing.two + 4,
  },
  chipsScroll: {
    paddingLeft: Spacing.three,
    paddingRight: Spacing.five,
    gap: Spacing.two,
  },
  chipsScrollHint: {
    position: "absolute",
    right: Spacing.two,
    top: Spacing.two + 10,
    width: 30,
    height: 30,
    borderRadius: Radii.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  filterChip: {
    minHeight: TouchTarget.min,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.pill,
    paddingVertical: Spacing.two,
    paddingHorizontal: 14,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: Typography.subtitle,
    fontWeight: "600",
    color: colors.text,
  },
  filterChipTextActive: {
    color: colors.white,
    fontWeight: "700",
  },
  sectionBlock: {
    width: "100%",
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  reportBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two + 4,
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
    fontSize: Typography.body,
    fontWeight: "700",
    color: colors.white,
  },
  reportBannerSubtitle: {
    fontSize: Typography.caption,
    color: colors.lightGreen,
    marginTop: Spacing.half,
  },
  reportBannerAction: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: colors.accent,
    borderRadius: Radii.pill,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  reportBannerActionText: {
    fontSize: Typography.caption,
    fontWeight: "800",
    color: colors.primary,
  },
  sectionHeaderBlock: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three + 2,
    paddingBottom: Spacing.two + 2,
  },
  sectionHeaderText: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: Typography.title,
    fontWeight: "800",
    color: colors.primary,
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: Typography.caption,
    color: colors.mutedText,
    marginTop: Spacing.half,
    ...Typography.tabularNums,
  },
  resetChip: {
    minHeight: TouchTarget.min,
    flexDirection: "row",
    alignItems: "center",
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
    fontWeight: "700",
    color: colors.primary,
  },
  listItemOuter: {
    width: "100%",
    maxWidth: MaxContentWidth,
    alignSelf: "center",
    paddingHorizontal: Spacing.three,
    marginBottom: 10,
  },
  productCard: {
    minHeight: 74,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.lg,
    paddingVertical: 13,
    paddingHorizontal: 13,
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
    gap: 3,
  },
  productName: {
    fontSize: Typography.body,
    fontWeight: "700",
    color: colors.primary,
    lineHeight: 19,
  },
  metaLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minWidth: 0,
  },
  productCategory: {
    fontSize: Typography.caption,
    color: colors.mutedText,
    flexShrink: 1,
  },
  metaDot: {
    fontSize: Typography.caption,
    color: colors.mutedText,
    flexShrink: 0,
  },
  productUnit: {
    fontSize: Typography.caption,
    fontWeight: "600",
    color: colors.text,
    flexShrink: 0,
    ...Typography.tabularNums,
  },
  reportMetaText: {
    fontSize: Typography.caption,
    fontWeight: "600",
    color: colors.secondary,
    marginTop: 1,
    ...Typography.tabularNums,
  },
  priceColumn: {
    alignItems: "flex-end",
    flexShrink: 0,
    marginLeft: 2,
  },
  priceLabel: {
    fontSize: Typography.caption,
    color: colors.mutedText,
  },
  priceValue: {
    fontSize: Typography.price,
    fontWeight: "800",
    color: colors.secondary,
    marginTop: 1,
    ...Typography.tabularNums,
  },
  priceUnit: {
    fontSize: Typography.caption,
    color: colors.mutedText,
  },
  insufficientBadge: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.sm,
    paddingHorizontal: 9,
    paddingVertical: 6,
    alignItems: "center",
  },
  insufficientText: {
    fontSize: Typography.caption,
    fontWeight: "600",
    color: colors.mutedText,
    ...Typography.tabularNums,
  },
  pressed: {
    opacity: 0.86,
  },
});
