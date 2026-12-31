import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Colors, MaxContentWidth, Spacing } from "@/constants/theme";
import { defaultArea, featuredProductNames, getSingleParam } from "@/data";
import { fetchHomePriceData, supabase } from "@/lib";
import { formatCurrency } from "@/utils";

const colors = Colors.light;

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
          setErrorMessage(result.errorMessage);
        } else {
          setCategories(result.categories);
          setFeaturedSummaries(result.featuredSummaries);
        }
      } catch {
        if (latestRequestIdRef.current !== requestId) {
          return;
        }
        setCategories([]);
        setFeaturedSummaries([]);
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

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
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
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>
              MolTol<Text style={styles.brandDot}>.</Text>
            </Text>
            <Text style={styles.headerSubtitle}>
              Your neighbourhood price tracker
            </Text>
          </View>

          <View style={styles.locationIcon}>
            <Ionicons
              name="location-outline"
              size={25}
              color={colors.secondary}
            />
          </View>
        </View>

        <View style={styles.areaSection}>
          <Text style={styles.sectionTitle}>Your Area</Text>
          <Text style={styles.sectionSubtitle}>
            Select your neighbourhood to see local prices.
          </Text>

          <Pressable style={styles.areaSelector} onPress={openChooseArea}>
            <Ionicons
              name="location-outline"
              size={21}
              color={colors.secondary}
              style={styles.areaSelectorIcon}
            />

            <Text style={styles.areaSelectorText}>{activeArea}</Text>

            <Ionicons name="chevron-down" size={22} color={colors.secondary} />
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator size="large" color={colors.secondary} />
            <Text style={styles.stateText}>Loading prices</Text>
          </View>
        ) : errorMessage ? (
          <View style={styles.section}>
            <View style={styles.errorCard}>
              <Ionicons
                name="cloud-offline-outline"
                size={28}
                color={colors.dangerText}
              />
              <Text style={styles.errorTitle}>{errorMessage}</Text>
              <Pressable
                style={styles.retryButton}
                onPress={() => loadHomeData()}
              >
                <Text style={styles.retryButtonText}>Try again</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <>
            <View style={styles.section}>
              <View style={styles.sectionHeadingRow}>
                <View>
                  <Text style={styles.sectionTitle}>Categories</Text>
                  <Text style={styles.sectionSubtitle}>
                    Browse prices by grocery category.
                  </Text>
                </View>
              </View>

              {categories.length > 0 ? (
                <View style={styles.categoryGrid}>
                  {categories.map((category) => (
                    <Pressable
                      key={category.id}
                      style={styles.categoryCard}
                      onPress={() =>
                        category.targetProductName &&
                        openItemPrices(category.targetProductName)
                      }
                    >
                      <View style={styles.categoryIcon}>
                        <MaterialCommunityIcons
                          name={category.icon || "basket-outline"}
                          size={29}
                          color={colors.secondary}
                        />
                      </View>

                      <Text style={styles.categoryName}>{category.name}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyText}>
                    No categories available right now.
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeadingRow}>
                <View>
                  <Text style={styles.sectionTitle}>Grocery Prices</Text>
                  <Text style={styles.sectionSubtitle}>
                    Usual prices in {activeArea}.
                  </Text>
                </View>
              </View>

              {featuredSummaries.length > 0 ? (
                featuredSummaries.map(({ product, summary }) => (
                  <Pressable
                    key={product.id}
                    style={styles.priceCard}
                    onPress={() => openItemPrices(product.name)}
                  >
                    <View style={styles.priceInfo}>
                      <Text style={styles.productName}>{product.name}</Text>
                      <Text style={styles.productUnit}>
                        {summary.validReportCount} report
                        {summary.validReportCount === 1 ? "" : "s"}
                      </Text>
                    </View>

                    <View style={styles.priceRight}>
                      <Text style={styles.priceLabel}>Usual price</Text>
                      <Text style={styles.price}>
                        {summary.hasEnoughReports
                          ? formatCurrency(summary.usualPrice)
                          : "Not enough"}
                      </Text>
                      <Text style={styles.priceUnit}>
                        {summary.hasEnoughReports
                          ? `per ${product.comparisonUnit}`
                          : "reports yet"}
                      </Text>
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={colors.textSecondary}
                    />
                  </Pressable>
                ))
              ) : (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyText}>
                    No grocery items found in {activeArea}.
                  </Text>
                </View>
              )}

              <Pressable style={styles.primaryButton} onPress={openReportPrice}>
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
  header: {
    width: "100%",
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.white,
  },
  logo: {
    fontSize: 27,
    fontWeight: "800",
    color: colors.primary,
    letterSpacing: -1,
  },
  brandDot: {
    color: colors.accent,
  },
  headerSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  locationIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.lightBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  areaSection: {
    width: "100%",
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.four,
  },
  section: {
    width: "100%",
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.primary,
  },
  sectionSubtitle: {
    fontSize: 12,
    lineHeight: 19,
    color: colors.textSecondary,
    marginTop: 5,
  },
  areaSelector: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    padding: 14,
    marginTop: Spacing.three,
  },
  areaSelectorIcon: {
    marginRight: 10,
  },
  areaSelectorText: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
  },
  sectionHeadingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.three,
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 11,
  },
  categoryCard: {
    width: "48%",
    minHeight: 115,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
  },
  categoryIcon: {
    width: 49,
    height: 49,
    borderRadius: 14,
    backgroundColor: colors.lightBlue,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 9,
  },
  categoryName: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary,
    textAlign: "center",
  },
  priceCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  priceInfo: {
    flex: 1,
    paddingRight: 8,
  },
  productName: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.primary,
  },
  productUnit: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 3,
  },
  priceRight: {
    alignItems: "flex-end",
    marginRight: 10,
  },
  priceLabel: {
    fontSize: 10,
    color: colors.textSecondary,
  },
  price: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.secondary,
    marginTop: 3,
  },
  priceUnit: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 4,
  },
  primaryButton: {
    backgroundColor: colors.secondary,
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: 9,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    marginTop: Spacing.three,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "700",
  },
  stateContainer: {
    width: "100%",
    maxWidth: MaxContentWidth,
    paddingVertical: Spacing.six,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  stateText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  errorCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: Spacing.four,
    alignItems: "center",
    gap: 12,
  },
  errorTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.dangerText,
    textAlign: "center",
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
    fontWeight: "700",
  },
  emptyCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: Spacing.four,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
  },
});
