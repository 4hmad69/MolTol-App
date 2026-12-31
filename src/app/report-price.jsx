import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import SearchBar from "@/components/SearchBar";
import {
  Colors,
  MaxContentWidth,
  Radii,
  Shadows,
  Spacing,
} from "@/constants/theme";
import {
  categories,
  defaultArea,
  findProduct,
  getProductsByCategory,
  getSingleParam,
  products as allProducts,
} from "@/data";
import { fetchShopsForArea, submitPriceReport, supabase } from "@/lib";
import { formatCurrency, normalizePrice } from "@/utils/priceNormalization";

const colors = Colors.light;
const ALL_CATEGORIES_ID = "all";

function getQuantityPresets(comparisonUnit) {
  if (comparisonUnit === "kg") {
    return ["500 g", "1 kg", "2 kg", "5 kg", "10 kg"];
  }
  if (comparisonUnit === "litre") {
    return ["250 ml", "500 ml", "1 litre", "1.5 litre", "2 litre"];
  }
  if (comparisonUnit === "dozen") {
    return ["1 dozen", "2 dozen"];
  }
  if (comparisonUnit === "pack") {
    return ["1 pack", "2 pack"];
  }
  if (comparisonUnit === "bar") {
    return ["1 bar", "2 bar"];
  }
  return ["1 kg", "500 g", "1 litre"];
}

export default function ReportPriceScreen() {
  const router = useRouter();
  const { item, area } = useLocalSearchParams();

  const initialArea = getSingleParam(area, defaultArea.name);
  const initialProduct = findProduct(getSingleParam(item));

  const [areaShops, setAreaShops] = useState([]);
  const [shopsLoading, setShopsLoading] = useState(true);
  const [shopsError, setShopsError] = useState(null);

  const [selectedCategoryId, setSelectedCategoryId] = useState(
    initialProduct ? initialProduct.categoryId : categories[0].id,
  );
  const [productQuery, setProductQuery] = useState("");
  const [shopQuery, setShopQuery] = useState("");

  const [selectedItem, setSelectedItem] = useState(
    initialProduct ? initialProduct.name : "",
  );
  const [selectedShop, setSelectedShop] = useState("");
  const [newShopName, setNewShopName] = useState("");
  const [quantity, setQuantity] = useState(
    initialProduct ? initialProduct.unit : "1 kg",
  );
  const [price, setPrice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const isSubmittingRef = useRef(false);
  const hasSubmittedRef = useRef(false);
  const latestShopsRequestIdRef = useRef(0);

  const loadShops = useCallback(async () => {
    const requestId = latestShopsRequestIdRef.current + 1;
    latestShopsRequestIdRef.current = requestId;

    setShopsLoading(true);
    setShopsError(null);
    try {
      const result = await fetchShopsForArea(supabase, initialArea);

      if (latestShopsRequestIdRef.current !== requestId) {
        return;
      }

      if (result.error) {
        setAreaShops([]);
        setShopsError(result.errorMessage);
      } else {
        setAreaShops(result.shops);
      }
    } catch {
      if (latestShopsRequestIdRef.current !== requestId) {
        return;
      }
      setAreaShops([]);
      setShopsError(
        "Could not reach the server. Check your internet connection and try again.",
      );
    } finally {
      if (latestShopsRequestIdRef.current === requestId) {
        setShopsLoading(false);
      }
    }
  }, [initialArea]);

  useEffect(() => {
    loadShops();
  }, [loadShops]);

  const normalizedProductQuery = productQuery.trim().toLowerCase();
  const displayedProducts = useMemo(() => {
    const baseList =
      normalizedProductQuery.length > 0
        ? allProducts
        : selectedCategoryId === ALL_CATEGORIES_ID
          ? allProducts.slice(0, 12)
          : getProductsByCategory(selectedCategoryId);

    if (!normalizedProductQuery) {
      return baseList;
    }

    return baseList.filter((product) =>
      product.name.toLowerCase().includes(normalizedProductQuery),
    );
  }, [normalizedProductQuery, selectedCategoryId]);

  const normalizedShopQuery = shopQuery.trim().toLowerCase();
  const filteredShops = useMemo(() => {
    if (!normalizedShopQuery) {
      return areaShops;
    }
    return areaShops.filter((shopItem) =>
      shopItem.name.toLowerCase().includes(normalizedShopQuery),
    );
  }, [areaShops, normalizedShopQuery]);

  const selectedProduct = useMemo(
    () => findProduct(selectedItem),
    [selectedItem],
  );

  const quantityPresets = useMemo(
    () => getQuantityPresets(selectedProduct?.comparisonUnit),
    [selectedProduct?.comparisonUnit],
  );

  const previewNormalized = useMemo(() => {
    if (!price.trim() || !quantity.trim()) {
      return null;
    }
    const result = normalizePrice(price, quantity, selectedProduct?.unit);
    return result.ok ? result : null;
  }, [price, quantity, selectedProduct]);

  const isOtherShop = selectedShop === "Other Shop";

  const clearSubmitError = () => {
    if (submitError) {
      setSubmitError(null);
    }
  };

  const handleSelectCategory = (categoryId) => {
    setSelectedCategoryId(categoryId);
    if (
      categoryId !== ALL_CATEGORIES_ID &&
      !normalizedProductQuery &&
      selectedItem
    ) {
      const itemsInCategory = getProductsByCategory(categoryId);
      if (!itemsInCategory.some((product) => product.name === selectedItem)) {
        setSelectedItem("");
      }
    }
    clearSubmitError();
  };

  const handleSelectProduct = (product) => {
    setSelectedItem(product.name);
    setSelectedCategoryId(product.categoryId);
    setQuantity(product.unit);
    setProductQuery("");
    clearSubmitError();
  };

  const handleSubmit = async () => {
    if (isSubmittingRef.current || hasSubmittedRef.current || submitting) {
      return;
    }

    isSubmittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const result = await submitPriceReport(supabase, {
        areaName: initialArea,
        product: selectedProduct,
        selectedShop,
        newShopName,
        quantity,
        price,
      });

      if (!result.ok) {
        if (result.title === "Report not sent") {
          setSubmitError(result.error);
        }
        Alert.alert(result.title, result.error);
        return;
      }

      hasSubmittedRef.current = true;

      if (result.shopCreated) {
        setAreaShops((prev) =>
          [...prev, result.shop].sort((a, b) => a.name.localeCompare(b.name)),
        );
      }

      Alert.alert(
        "Report sent",
        `Your price report has been saved.\n\nItem: ${result.product.name}\nShop: ${result.shop.name}\nPrice paid: ${formatCurrency(result.normalized.originalPrice)}\nCalculated price: ${formatCurrency(result.normalized.normalizedPrice, { maximumFractionDigits: 2 })} per ${result.normalized.comparisonUnit}`,
        [
          {
            text: "OK",
            onPress: () =>
              router.replace({
                pathname: "/",
                params: {
                  area: result.area.name,
                  item: result.product.name,
                },
              }),
          },
        ],
      );
    } catch {
      const message = "Could not save your price report. Please try again.";
      setSubmitError(message);
      Alert.alert("Report not sent", message);
    } finally {
      isSubmittingRef.current = false;
      if (!hasSubmittedRef.current) {
        setSubmitting(false);
      }
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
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

            <View style={styles.headerCopy}>
              <Text style={styles.headerTitle}>Report a Price</Text>
              <Text style={styles.headerSubtitle}>
                Help neighbours compare real local rates
              </Text>
            </View>

            <View style={styles.headerSpacer} />
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.bodyWrapper}>
            <View style={[styles.areaBanner, Shadows?.card]}>
              <View style={styles.areaBannerIcon}>
                <Ionicons name="location" size={18} color={colors.white} />
              </View>
              <View style={styles.areaBannerCopy}>
                <Text style={styles.areaBannerLabel}>Reporting for area</Text>
                <Text style={styles.areaBannerValue}>{initialArea}</Text>
              </View>
            </View>

            <View style={[styles.card, Shadows?.card]}>
              <View style={styles.stepHeader}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>1</Text>
                </View>
                <View style={styles.stepHeaderCopy}>
                  <Text style={styles.stepTitle}>Select Product</Text>
                  <Text style={styles.stepSubtitle}>
                    Search all items or filter by category
                  </Text>
                </View>
              </View>

              {selectedProduct ? (
                <View style={styles.selectedPill}>
                  <Ionicons
                    name="checkmark-circle"
                    size={16}
                    color={colors.secondary}
                  />
                  <Text style={styles.selectedPillText} numberOfLines={1}>
                    {selectedProduct.name} ({selectedProduct.unit})
                  </Text>
                </View>
              ) : null}

              <SearchBar
                value={productQuery}
                onChangeText={setProductQuery}
                placeholder="Search any grocery item..."
                editable={!submitting}
                accessibilityLabel="Search grocery items"
              />

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryChipsScroll}
                keyboardShouldPersistTaps="handled"
              >
                <Pressable
                  onPress={() => handleSelectCategory(ALL_CATEGORIES_ID)}
                  disabled={submitting}
                  style={[
                    styles.catChip,
                    selectedCategoryId === ALL_CATEGORIES_ID &&
                      styles.catChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.catChipText,
                      selectedCategoryId === ALL_CATEGORIES_ID &&
                        styles.catChipTextActive,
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
                      onPress={() => handleSelectCategory(category.id)}
                      disabled={submitting}
                      style={[
                        styles.catChip,
                        isActive && styles.catChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.catChipText,
                          isActive && styles.catChipTextActive,
                        ]}
                      >
                        {category.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {displayedProducts.length > 0 ? (
                <View style={styles.chipsWrap}>
                  {displayedProducts.map((product) => {
                    const isSelected = selectedItem === product.name;
                    return (
                      <Pressable
                        key={product.id}
                        onPress={() => handleSelectProduct(product)}
                        disabled={submitting}
                        style={[
                          styles.choiceChip,
                          isSelected && styles.choiceChipSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.choiceChipText,
                            isSelected && styles.choiceChipTextSelected,
                          ]}
                        >
                          {product.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.inlineEmpty}>
                  <Text style={styles.inlineEmptyText}>
                    No product matches &ldquo;{productQuery.trim()}&rdquo;.
                  </Text>
                  <Pressable onPress={() => setProductQuery("")}>
                    <Text style={styles.inlineLinkText}>Clear search</Text>
                  </Pressable>
                </View>
              )}
            </View>

            <View style={[styles.card, Shadows?.card]}>
              <View style={styles.stepHeader}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>2</Text>
                </View>
                <View style={styles.stepHeaderCopy}>
                  <Text style={styles.stepTitle}>Select Shop</Text>
                  <Text style={styles.stepSubtitle}>
                    Pick a shop in {initialArea} or add a new one
                  </Text>
                </View>
              </View>

              {shopsLoading ? (
                <View style={styles.inlineStatus}>
                  <ActivityIndicator size="small" color={colors.secondary} />
                  <Text style={styles.inlineStatusText}>Loading shops...</Text>
                </View>
              ) : shopsError ? (
                <View style={styles.shopErrorBox}>
                  <Text style={styles.shopErrorText}>{shopsError}</Text>
                  <Pressable style={styles.retryLink} onPress={loadShops}>
                    <Text style={styles.retryLinkText}>Try again</Text>
                  </Pressable>
                </View>
              ) : areaShops.length === 0 ? (
                <Text style={styles.emptyShopsHint}>
                  No shops listed yet for this area. Select Other Shop to add
                  one.
                </Text>
              ) : null}

              {areaShops.length > 0 ? (
                <SearchBar
                  value={shopQuery}
                  onChangeText={setShopQuery}
                  placeholder="Search shop name..."
                  editable={!submitting}
                  accessibilityLabel="Search shops"
                />
              ) : null}

              <View style={styles.chipsWrap}>
                {filteredShops.map((shopItem) => {
                  const shop = shopItem.name;
                  const isSelected = selectedShop === shop;
                  return (
                    <Pressable
                      key={shopItem.id}
                      onPress={() => {
                        setSelectedShop(shop);
                        clearSubmitError();
                      }}
                      disabled={submitting}
                      style={[
                        styles.choiceChip,
                        isSelected && styles.choiceChipSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.choiceChipText,
                          isSelected && styles.choiceChipTextSelected,
                        ]}
                      >
                        {shop}
                      </Text>
                    </Pressable>
                  );
                })}

                <Pressable
                  onPress={() => {
                    setSelectedShop("Other Shop");
                    clearSubmitError();
                  }}
                  disabled={submitting}
                  style={[
                    styles.choiceChip,
                    styles.otherShopChip,
                    isOtherShop && styles.choiceChipSelected,
                  ]}
                >
                  <Ionicons
                    name="add-circle-outline"
                    size={14}
                    color={isOtherShop ? colors.primary : colors.secondary}
                  />
                  <Text
                    style={[
                      styles.choiceChipText,
                      isOtherShop && styles.choiceChipTextSelected,
                    ]}
                  >
                    Other Shop
                  </Text>
                </Pressable>
              </View>

              {normalizedShopQuery && filteredShops.length === 0 ? (
                <View style={styles.inlineEmpty}>
                  <Text style={styles.inlineEmptyText}>
                    No shop matches &ldquo;{shopQuery.trim()}&rdquo;.
                  </Text>
                  <Pressable onPress={() => setShopQuery("")}>
                    <Text style={styles.inlineLinkText}>Clear search</Text>
                  </Pressable>
                </View>
              ) : null}

              {isOtherShop ? (
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>New Shop Name</Text>
                  <View style={styles.inputContainer}>
                    <Ionicons
                      name="storefront-outline"
                      size={19}
                      color={colors.muted}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="Enter new shop name"
                      placeholderTextColor={colors.muted}
                      value={newShopName}
                      onChangeText={(text) => {
                        setNewShopName(text);
                        clearSubmitError();
                      }}
                      editable={!submitting}
                      autoCapitalize="words"
                    />
                  </View>
                </View>
              ) : null}
            </View>

            <View style={[styles.card, Shadows?.card]}>
              <View style={styles.stepHeader}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>3</Text>
                </View>
                <View style={styles.stepHeaderCopy}>
                  <Text style={styles.stepTitle}>Quantity &amp; Price</Text>
                  <Text style={styles.stepSubtitle}>
                    Enter the amount bought and total price paid
                  </Text>
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Quantity</Text>
                <View style={styles.inputContainer}>
                  <Ionicons
                    name="scale-outline"
                    size={19}
                    color={colors.muted}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. 1 kg, 500 g, 1 litre"
                    placeholderTextColor={colors.muted}
                    value={quantity}
                    onChangeText={(text) => {
                      setQuantity(text);
                      clearSubmitError();
                    }}
                    editable={!submitting}
                  />
                </View>

                <View style={styles.presetRow}>
                  {quantityPresets.map((preset) => {
                    const isPresetActive =
                      quantity.trim().toLowerCase() === preset.toLowerCase();
                    return (
                      <Pressable
                        key={preset}
                        onPress={() => {
                          setQuantity(preset);
                          clearSubmitError();
                        }}
                        disabled={submitting}
                        style={[
                          styles.presetChip,
                          isPresetActive && styles.presetChipActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.presetChipText,
                            isPresetActive && styles.presetChipTextActive,
                          ]}
                        >
                          {preset}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Price Paid (PKR)</Text>
                <View style={styles.inputContainer}>
                  <Text style={styles.currencyPrefix}>Rs.</Text>
                  <TextInput
                    style={styles.priceInput}
                    placeholder="0"
                    placeholderTextColor={colors.muted}
                    value={price}
                    onChangeText={(text) => {
                      setPrice(text);
                      clearSubmitError();
                    }}
                    editable={!submitting}
                    keyboardType="decimal-pad"
                  />
                </View>
              </View>

              {previewNormalized ? (
                <View style={styles.previewCard}>
                  <View style={styles.previewIcon}>
                    <Ionicons
                      name="calculator-outline"
                      size={20}
                      color={colors.secondary}
                    />
                  </View>
                  <View style={styles.previewCopy}>
                    <Text style={styles.previewLabel}>
                      Normalized unit price
                    </Text>
                    <Text style={styles.previewValue}>
                      {formatCurrency(previewNormalized.normalizedPrice, {
                        maximumFractionDigits: 2,
                      })}{" "}
                      <Text style={styles.previewUnit}>
                        per {previewNormalized.comparisonUnit}
                      </Text>
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>

            {submitError ? (
              <View style={styles.errorBanner}>
                <Ionicons
                  name="alert-circle-outline"
                  size={20}
                  color={colors.dangerText}
                />
                <View style={styles.errorBannerCopy}>
                  <Text style={styles.errorBannerTitle}>Report not sent</Text>
                  <Text style={styles.errorBannerBody}>{submitError}</Text>
                </View>
              </View>
            ) : null}

            <Pressable
              style={({ pressed }) => [
                styles.submitButton,
                Shadows?.elevated,
                submitting && styles.submitButtonDisabled,
                pressed && styles.pressed,
              ]}
              onPress={handleSubmit}
              disabled={submitting}
              accessibilityRole="button"
            >
              {submitting ? (
                <>
                  <ActivityIndicator size="small" color={colors.white} />
                  <Text style={styles.submitButtonText}>Sending...</Text>
                </>
              ) : (
                <>
                  <Ionicons name="send-outline" size={18} color={colors.white} />
                  <Text style={styles.submitButtonText}>Send Report</Text>
                </>
              )}
            </Pressable>

            <Text style={styles.footerNote}>
              Your report is submitted anonymously and helps shoppers in{" "}
              {initialArea}.
            </Text>
          </View>
        </ScrollView>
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.three,
    paddingVertical: 13,
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.lightGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  headerCopy: {
    flex: 1,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.primary,
  },
  headerSubtitle: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 1,
  },
  headerSpacer: {
    width: 40,
  },
  scrollContent: {
    alignItems: "center",
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.five,
  },
  bodyWrapper: {
    width: "100%",
    maxWidth: MaxContentWidth,
    gap: 14,
  },
  areaBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.lightGreen,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: Radii.lg,
    padding: 13,
  },
  areaBannerIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  areaBannerCopy: {
    flex: 1,
  },
  areaBannerLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.secondary,
  },
  areaBannerValue: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.primary,
    marginTop: 1,
  },
  card: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.lg,
    padding: 15,
    gap: 12,
  },
  stepHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  stepBadge: {
    width: 28,
    height: 28,
    borderRadius: Radii.pill,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  stepBadgeText: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.white,
  },
  stepHeaderCopy: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.primary,
  },
  stepSubtitle: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 1,
  },
  selectedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.lightGreen,
    borderRadius: Radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  selectedPillText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
    flex: 1,
  },
  categoryChipsScroll: {
    gap: 7,
    paddingVertical: 2,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  catChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.text,
  },
  catChipTextActive: {
    color: colors.white,
    fontWeight: "700",
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  choiceChip: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: Radii.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  otherShopChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderStyle: "dashed",
    borderColor: colors.secondary,
  },
  choiceChipSelected: {
    backgroundColor: colors.lightGreen,
    borderColor: colors.secondary,
    borderStyle: "solid",
  },
  choiceChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.text,
  },
  choiceChipTextSelected: {
    color: colors.primary,
    fontWeight: "800",
  },
  inlineEmpty: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    backgroundColor: colors.background,
    borderRadius: Radii.sm,
    padding: 10,
  },
  inlineEmptyText: {
    flex: 1,
    fontSize: 12,
    color: colors.muted,
  },
  inlineLinkText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.secondary,
  },
  inlineStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  inlineStatusText: {
    fontSize: 12,
    color: colors.muted,
  },
  emptyShopsHint: {
    fontSize: 12,
    color: colors.muted,
    lineHeight: 17,
  },
  shopErrorBox: {
    backgroundColor: colors.dangerBg,
    borderRadius: Radii.sm,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  shopErrorText: {
    flex: 1,
    fontSize: 12,
    color: colors.dangerText,
  },
  retryLink: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  retryLinkText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary,
  },
  inputGroup: {
    gap: 8,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
  },
  inputContainer: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.md,
    backgroundColor: colors.white,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    paddingVertical: 11,
  },
  currencyPrefix: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.primary,
  },
  priceInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: colors.primary,
    paddingVertical: 11,
  },
  presetRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  presetChipActive: {
    backgroundColor: colors.lightGreen,
    borderColor: colors.secondary,
  },
  presetChipText: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.muted,
  },
  presetChipTextActive: {
    color: colors.primary,
    fontWeight: "700",
  },
  previewCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.lightGreen,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: Radii.md,
    padding: 13,
    marginTop: 2,
  },
  previewIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  previewCopy: {
    flex: 1,
  },
  previewLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.secondary,
  },
  previewValue: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.primary,
    marginTop: 1,
  },
  previewUnit: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.secondary,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: "#E5B4AE",
    borderRadius: Radii.md,
    padding: 13,
  },
  errorBannerCopy: {
    flex: 1,
  },
  errorBannerTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.dangerText,
  },
  errorBannerBody: {
    fontSize: 12,
    color: colors.dangerText,
    marginTop: 2,
    lineHeight: 17,
  },
  submitButton: {
    minHeight: 52,
    backgroundColor: colors.primary,
    borderRadius: Radii.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    marginTop: 2,
  },
  submitButtonDisabled: {
    opacity: 0.72,
  },
  submitButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "700",
  },
  footerNote: {
    textAlign: "center",
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 2,
  },
  pressed: {
    opacity: 0.86,
  },
});
