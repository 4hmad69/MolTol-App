import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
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
  getShopsForArea,
} from "@/data";
import { getSingleParam } from "@/data/models";

const colors = Colors.light;

export default function ReportPriceScreen() {
  const router = useRouter();
  const { item, area } = useLocalSearchParams();

  const initialArea = getSingleParam(area, defaultArea.name);
  const initialProduct = findProduct(getSingleParam(item));

  const areaShops = useMemo(() => getShopsForArea(initialArea), [initialArea]);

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

  const categoryProducts = useMemo(
    () => getProductsByCategory(selectedCategoryId),
    [selectedCategoryId],
  );

  const isOtherShop = selectedShop === "Other Shop";

  const handleSelectCategory = (categoryId) => {
    setSelectedCategoryId(categoryId);
    const itemsInCategory = getProductsByCategory(categoryId);
    if (!itemsInCategory.some((product) => product.name === selectedItem)) {
      setSelectedItem("");
    }
  };

  const handleSelectProduct = (product) => {
    setSelectedItem(product.name);
    setQuantity(product.unit);
  };

  const getPricePerUnit = () => {
    const quantityMatch = quantity
      .trim()
      .match(
        /^(\d+(\.\d+)?)\s*(kg|kgs|kilograms?|g|grams?|l|litres?|liters?|ml|millilitres?|milliliters?)$/i,
      );

    if (!quantityMatch) {
      return null;
    }

    const amount = Number(quantityMatch[1]);
    const unit = quantityMatch[3].toLowerCase();

    if (!Number.isFinite(amount) || amount <= 0) {
      return null;
    }

    let normalizedQuantity = amount;
    let displayUnit = "kg";

    if (["g", "gram", "grams"].includes(unit)) {
      normalizedQuantity = amount / 1000;
    } else if (
      ["ml", "millilitre", "millilitres", "milliliter", "milliliters"].includes(
        unit,
      )
    ) {
      normalizedQuantity = amount / 1000;
      displayUnit = "litre";
    } else if (["l", "litre", "litres", "liter", "liters"].includes(unit)) {
      displayUnit = "litre";
    }

    return {
      value: Number(price) / normalizedQuantity,
      unit: displayUnit,
    };
  };

  const handleSubmit = () => {
    if (!selectedItem) {
      Alert.alert("Missing Information", "Please select a grocery item.");
      return;
    }

    if (!selectedShop) {
      Alert.alert("Missing Information", "Please select a shop.");
      return;
    }

    if (isOtherShop && !newShopName.trim()) {
      Alert.alert("Missing Information", "Please enter the shop name.");
      return;
    }

    if (!quantity.trim()) {
      Alert.alert("Missing Information", "Please enter the quantity.");
      return;
    }

    if (
      !price.trim() ||
      !Number.isFinite(Number(price)) ||
      Number(price) <= 0
    ) {
      Alert.alert(
        "Invalid Price",
        "Please enter a valid price greater than zero.",
      );
      return;
    }

    const calculatedPrice = getPricePerUnit();

    if (!calculatedPrice) {
      Alert.alert(
        "Invalid Quantity",
        "Enter quantity in a supported format, such as 1 kg, 500 g, 1 litre or 500 ml.",
      );
      return;
    }

    const shop = isOtherShop ? newShopName.trim() : selectedShop;

    Alert.alert(
      "Report sent",
      `Your price report has been submitted successfully.\n\nItem: ${selectedItem}\nShop: ${shop}\nPrice paid: Rs. ${Number(price).toLocaleString("en-PK")}\nCalculated price: Rs. ${calculatedPrice.value.toLocaleString("en-PK", { maximumFractionDigits: 2 })} per ${calculatedPrice.unit}`,
      [
        {
          text: "OK",
          onPress: () =>
            router.replace({
              pathname: "/",
              params: { area: initialArea },
            }),
        },
      ],
    );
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
            <View style={styles.itemsContainer}>
              {areaShops.map((shopItem) => {
                const shop = shopItem.name;
                const isSelected = selectedShop === shop;

                return (
                  <Pressable
                    key={shopItem.id}
                    onPress={() => setSelectedShop(shop)}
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
                onPress={() => setSelectedShop("Other Shop")}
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
                  onChangeText={setNewShopName}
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
                onChangeText={setQuantity}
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
                onChangeText={setPrice}
                keyboardType="decimal-pad"
              />
            </View>

            <Pressable style={styles.submitButton} onPress={handleSubmit}>
              <Ionicons name="send-outline" size={19} color={colors.white} />
              <Text style={styles.submitButtonText}>Send</Text>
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
  submitButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "700",
  },
  note: {
    textAlign: "center",
    color: colors.muted,
    fontSize: 12,
    marginTop: 14,
    lineHeight: 18,
  },
});
