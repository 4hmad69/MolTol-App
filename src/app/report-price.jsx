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

import { Colors } from "@/constants/theme";
import {
  categories,
  defaultArea,
  findProduct,
  getProductsByCategory,
  getSingleParam,
} from "@/data";
import { fetchShopsForArea, submitPriceReport, supabase } from "@/lib";
import { formatCurrency, normalizePrice } from "@/utils/priceNormalization";

const colors = Colors.light;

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
      setShopsError("Could not reach the server. Check your internet connection and try again.");
    } finally {
      if (latestShopsRequestIdRef.current === requestId) {
        setShopsLoading(false);
      }
    }
  }, [initialArea]);

  useEffect(() => {
    loadShops();
  }, [loadShops]);

  const categoryProducts = useMemo(
    () => getProductsByCategory(selectedCategoryId),
    [selectedCategoryId],
  );

  const selectedProduct = useMemo(
    () => findProduct(selectedItem),
    [selectedItem],
  );

  const previewNormalized = useMemo(() => {
    if (!price.trim() || !quantity.trim()) {
      return null;
    }
    const result = normalizePrice(price, quantity, selectedProduct?.unit);
    return result.ok ? result : null;
  }, [price, quantity, selectedProduct]);

  const isOtherShop = selectedShop === "Other Shop";

  const handleSelectCategory = (categoryId) => {
    setSelectedCategoryId(categoryId);
    const itemsInCategory = getProductsByCategory(categoryId);
    if (!itemsInCategory.some((product) => product.name === selectedItem)) {
      setSelectedItem("");
    }
    if (submitError) {
      setSubmitError(null);
    }
  };

  const handleSelectProduct = (product) => {
    setSelectedItem(product.name);
    setQuantity(product.unit);
    if (submitError) {
      setSubmitError(null);
    }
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
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Pressable style={styles.backButton} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={22} color={colors.primary} />
            </Pressable>

            <View>
              <Text style={styles.headerTitle}>Report a Price</Text>
              <Text style={styles.headerSubtitle}>
                Share a grocery price from your local shop
              </Text>
            </View>
          </View>

          <View style={styles.areaCard}>
            <Ionicons
              name="location-outline"
              size={19}
              color={colors.secondary}
            />
            <Text style={styles.areaText}>Your area: {initialArea}</Text>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>Price Details</Text>
            <Text style={styles.sectionDescription}>
              Enter the product and its current shop price.
            </Text>

            <Text style={styles.label}>Category</Text>
            <View style={styles.itemsContainer}>
              {categories.map((category) => {
                const isSelected = selectedCategoryId === category.id;

                return (
                  <Pressable
                    key={category.id}
                    onPress={() => handleSelectCategory(category.id)}
                    disabled={submitting}
                    style={[
                      styles.itemChip,
                      isSelected && styles.selectedItemChip,
                    ]}
                  >
                    <Text
                      style={[
                        styles.itemChipText,
                        isSelected && styles.selectedItemChipText,
                      ]}
                    >
                      {category.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>Grocery Item</Text>
            <View style={styles.itemsContainer}>
              {categoryProducts.map((product) => {
                const isSelected = selectedItem === product.name;

                return (
                  <Pressable
                    key={product.id}
                    onPress={() => handleSelectProduct(product)}
                    disabled={submitting}
                    style={[
                      styles.itemChip,
                      isSelected && styles.selectedItemChip,
                    ]}
                  >
                    <Text
                      style={[
                        styles.itemChipText,
                        isSelected && styles.selectedItemChipText,
                      ]}
                    >
                      {product.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>Shop Name</Text>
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
                No shops listed yet for this area. Select Other Shop to add one.
              </Text>
            ) : null}

            <View style={styles.itemsContainer}>
              {areaShops.map((shopItem) => {
                const shop = shopItem.name;
                const isSelected = selectedShop === shop;

                return (
                  <Pressable
                    key={shopItem.id}
                    onPress={() => {
                      setSelectedShop(shop);
                      if (submitError) {
                        setSubmitError(null);
                      }
                    }}
                    disabled={submitting}
                    style={[
                      styles.itemChip,
                      isSelected && styles.selectedItemChip,
                    ]}
                  >
                    <Text
                      style={[
                        styles.itemChipText,
                        isSelected && styles.selectedItemChipText,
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
                  if (submitError) {
                    setSubmitError(null);
                  }
                }}
                disabled={submitting}
                style={[
                  styles.itemChip,
                  isOtherShop && styles.selectedItemChip,
                ]}
              >
                <Text
                  style={[
                    styles.itemChipText,
                    isOtherShop && styles.selectedItemChipText,
                  ]}
                >
                  Other Shop
                </Text>
              </Pressable>
            </View>

            {isOtherShop && (
              <View style={styles.inputContainer}>
                <Ionicons
                  name="storefront-outline"
                  size={20}
                  color={colors.muted}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Enter new shop name"
                  placeholderTextColor={colors.muted}
                  value={newShopName}
                  onChangeText={(text) => {
                    setNewShopName(text);
                    if (submitError) {
                      setSubmitError(null);
                    }
                  }}
                  editable={!submitting}
                  autoCapitalize="words"
                />
              </View>
            )}

            <Text style={styles.label}>Quantity</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="scale-outline" size={20} color={colors.muted} />
              <TextInput
                style={styles.input}
                placeholder="e.g. 1 kg, 500 g, 1 litre"
                placeholderTextColor={colors.muted}
                value={quantity}
                onChangeText={(text) => {
                  setQuantity(text);
                  if (submitError) {
                    setSubmitError(null);
                  }
                }}
                editable={!submitting}
              />
            </View>

            <Text style={styles.label}>Price (PKR)</Text>
            <View style={styles.inputContainer}>
              <Text style={styles.currency}>Rs.</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter price"
                placeholderTextColor={colors.muted}
                value={price}
                onChangeText={(text) => {
                  setPrice(text);
                  if (submitError) {
                    setSubmitError(null);
                  }
                }}
                editable={!submitting}
                keyboardType="decimal-pad"
              />
            </View>

            {previewNormalized && (
              <Text style={styles.previewText}>
                Calculated price:{" "}
                {formatCurrency(previewNormalized.normalizedPrice, {
                  maximumFractionDigits: 2,
                })}{" "}
                per {previewNormalized.comparisonUnit}
              </Text>
            )}

            {submitError ? (
              <View style={styles.errorBanner}>
                <Ionicons
                  name="alert-circle-outline"
                  size={18}
                  color={colors.dangerText}
                />
                <View style={styles.errorBannerTextWrap}>
                  <Text style={styles.errorBannerTitle}>Report not sent</Text>
                  <Text style={styles.errorBannerBody}>{submitError}</Text>
                </View>
              </View>
            ) : null}

            <Pressable
              style={[
                styles.submitButton,
                submitting && styles.submitButtonDisabled,
              ]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <ActivityIndicator size="small" color={colors.white} />
                  <Text style={styles.submitButtonText}>Sending...</Text>
                </>
              ) : (
                <>
                  <Ionicons name="send-outline" size={19} color={colors.white} />
                  <Text style={styles.submitButtonText}>Send</Text>
                </>
              )}
            </Pressable>

            <Text style={styles.note}>
              Please make sure the price and quantity are accurate.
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
  scrollContent: {
    padding: 20,
    paddingBottom: 35,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 22,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.primary,
  },
  headerSubtitle: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 4,
  },
  areaCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    backgroundColor: colors.lightBlue,
    padding: 13,
    borderRadius: 10,
    marginBottom: 18,
  },
  areaText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.primary,
  },
  formCard: {
    backgroundColor: colors.white,
    borderRadius: 15,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: colors.primary,
  },
  sectionDescription: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 5,
    marginBottom: 22,
    lineHeight: 19,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 10,
    marginTop: 16,
  },
  itemsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
  },
  itemChip: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 9,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectedItemChip: {
    backgroundColor: colors.lightBlue,
    borderColor: colors.secondary,
  },
  itemChipText: {
    fontSize: 12,
    color: colors.text,
    fontWeight: "500",
  },
  selectedItemChipText: {
    color: colors.primary,
    fontWeight: "700",
  },
  inputContainer: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    backgroundColor: colors.white,
    marginTop: 12,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    paddingVertical: 12,
  },
  currency: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.primary,
  },
  previewText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.secondary,
    marginTop: 10,
  },
  submitButton: {
    minHeight: 52,
    backgroundColor: colors.primary,
    borderRadius: 9,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 28,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "700",
  },
  inlineStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  inlineStatusText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  emptyShopsHint: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 10,
    lineHeight: 17,
  },
  shopErrorBox: {
    backgroundColor: colors.dangerBg,
    borderRadius: 9,
    padding: 10,
    marginBottom: 10,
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
  errorBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    backgroundColor: colors.dangerBg,
    borderRadius: 9,
    padding: 12,
    marginTop: 18,
  },
  errorBannerTextWrap: {
    flex: 1,
  },
  errorBannerTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.dangerText,
  },
  errorBannerBody: {
    fontSize: 12,
    color: colors.dangerText,
    marginTop: 2,
    lineHeight: 17,
  },
  note: {
    textAlign: "center",
    color: colors.muted,
    fontSize: 12,
    marginTop: 14,
    lineHeight: 18,
  },
});
