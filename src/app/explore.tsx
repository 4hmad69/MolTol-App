
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, MaxContentWidth, Spacing } from '@/constants/theme';

const colors = Colors.light;

const categories = [
  'All Categories',
  'Flour & Grains',
  'Cooking Essentials',
  'Dairy & Eggs',
  'Fruits & Vegetables',
  'Meat & Poultry',
  'Beverages',
  'Household Items',
];

const areas = [
  'All Areas',
  'Johar Town',
  'Model Town',
  'Garden Town',
  'Township',
];

const products = [
  {
    id: 1,
    name: 'Wheat Flour',
    unit: '1 kg',
    category: 'Flour & Grains',
    shop: 'Local Grocery Store',
    area: 'Johar Town',
    price: 160,
  },
  {
    id: 2,
    name: 'Wheat Flour',
    unit: '1 kg',
    category: 'Flour & Grains',
    shop: 'Al Madina Store',
    area: 'Model Town',
    price: 155,
  },
  {
    id: 3,
    name: 'Wheat Flour',
    unit: '1 kg',
    category: 'Flour & Grains',
    shop: 'Fresh Mart',
    area: 'Garden Town',
    price: 165,
  },
  {
    id: 4,
    name: 'Sugar',
    unit: '1 kg',
    category: 'Cooking Essentials',
    shop: 'Al Madina Store',
    area: 'Model Town',
    price: 175,
  },
  {
    id: 5,
    name: 'Sugar',
    unit: '1 kg',
    category: 'Cooking Essentials',
    shop: 'City General Store',
    area: 'Township',
    price: 180,
  },
  {
    id: 6,
    name: 'Cooking Oil',
    unit: '1 litre',
    category: 'Cooking Essentials',
    shop: 'Fresh Mart',
    area: 'Garden Town',
    price: 540,
  },
  {
    id: 7,
    name: 'Cooking Oil',
    unit: '1 litre',
    category: 'Cooking Essentials',
    shop: 'Local Grocery Store',
    area: 'Johar Town',
    price: 525,
  },
  {
    id: 8,
    name: 'Basmati Rice',
    unit: '1 kg',
    category: 'Flour & Grains',
    shop: 'City General Store',
    area: 'Township',
    price: 320,
  },
  {
    id: 9,
    name: 'Fresh Milk',
    unit: '1 litre',
    category: 'Dairy & Eggs',
    shop: 'Local Grocery Store',
    area: 'Johar Town',
    price: 230,
  },
  {
    id: 10,
    name: 'Fresh Milk',
    unit: '1 litre',
    category: 'Dairy & Eggs',
    shop: 'Fresh Mart',
    area: 'Garden Town',
    price: 240,
  },
  {
    id: 11,
    name: 'Eggs',
    unit: 'Dozen',
    category: 'Dairy & Eggs',
    shop: 'Al Madina Store',
    area: 'Model Town',
    price: 360,
  },
  {
    id: 12,
    name: 'Bananas',
    unit: '1 dozen',
    category: 'Fruits & Vegetables',
    shop: 'City General Store',
    area: 'Township',
    price: 180,
  },
  {
    id: 13,
    name: 'Chicken',
    unit: '1 kg',
    category: 'Meat & Poultry',
    shop: 'Fresh Mart',
    area: 'Garden Town',
    price: 620,
  },
  {
    id: 14,
    name: 'Mineral Water',
    unit: '1.5 litre',
    category: 'Beverages',
    shop: 'Local Grocery Store',
    area: 'Johar Town',
    price: 100,
  },
  {
    id: 15,
    name: 'Dishwashing Liquid',
    unit: '500 ml',
    category: 'Household Items',
    shop: 'Al Madina Store',
    area: 'Model Town',
    price: 210,
  },
];

export default function ExploreScreen() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [selectedArea, setSelectedArea] = useState('All Areas');
  const [activeDropdown, setActiveDropdown] = useState<'category' | 'area' | null>(null);

  const filteredProducts = useMemo(() => {
    return products
      .filter((product) =>
        product.name.toLowerCase().includes(search.trim().toLowerCase())
      )
      .filter(
        (product) =>
          selectedCategory === 'All Categories' ||
          product.category === selectedCategory
      )
      .filter(
        (product) =>
          selectedArea === 'All Areas' || product.area === selectedArea
      )
      .sort((a, b) => a.price - b.price);
  }, [search, selectedCategory, selectedArea]);

  const clearFilters = () => {
    setSearch('');
    setSelectedCategory('All Categories');
    setSelectedArea('All Areas');
    setActiveDropdown(null);
  };

  const hasActiveFilters =
    search.trim() !== '' ||
    selectedCategory !== 'All Categories' ||
    selectedArea !== 'All Areas';

  const getCategoryIcon = (category: string) => {
    const icons: Record<string, keyof typeof MaterialCommunityIcons.glyphMap> = {
      'Flour & Grains': 'barley',
      'Cooking Essentials': 'pot-steam-outline',
      'Dairy & Eggs': 'cow',
      'Fruits & Vegetables': 'food-apple-outline',
      'Meat & Poultry': 'food-drumstick-outline',
      Beverages: 'cup-water',
      'Household Items': 'spray-bottle',
    };

    return icons[category] ?? 'basket-outline';
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>
              MolTol<Text style={styles.brandDot}>.</Text>
            </Text>
            <Text style={styles.headerSubtitle}>Compare local grocery prices</Text>
          </View>
          <View style={styles.headerIcon}>
            <Ionicons name="pricetag-outline" size={23} color={colors.secondary} />
          </View>
        </View>

        <View style={styles.pageHeading}>
          <Text style={styles.pageTitle}>Compare Prices</Text>
          <Text style={styles.pageDescription}>
            Find the best prices for everyday products across local shops.
          </Text>
        </View>

        <View style={styles.filterCard}>
          <Text style={styles.filterTitle}>Find Your Products</Text>

          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={21} color={colors.textSecondary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search products..."
              placeholderTextColor={colors.muted}
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch('')}>
                <Ionicons name="close-circle" size={20} color={colors.textSecondary} />
              </Pressable>
            )}
          </View>

          <Text style={styles.fieldLabel}>Product Category</Text>

          <Pressable
            style={styles.filterSelector}
            onPress={() =>
              setActiveDropdown(activeDropdown === 'category' ? null : 'category')
            }
          >
            <Ionicons name="grid-outline" size={19} color={colors.secondary} />
            <Text style={styles.filterSelectorText}>{selectedCategory}</Text>
            <Ionicons
              name={activeDropdown === 'category' ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={colors.secondary}
            />
          </Pressable>

          {activeDropdown === 'category' && (
            <View style={styles.dropdownOptions}>
              {categories.map((category) => (
                <Pressable
                  key={category}
                  style={styles.dropdownOption}
                  onPress={() => {
                    setSelectedCategory(category);
                    setActiveDropdown(null);
                  }}
                >
                  <Text
                    style={[
                      styles.dropdownOptionText,
                      selectedCategory === category && styles.selectedOptionText,
                    ]}
                  >
                    {category}
                  </Text>
                  {selectedCategory === category && (
                    <Ionicons name="checkmark" size={19} color={colors.secondary} />
                  )}
                </Pressable>
              ))}
            </View>
          )}

          <Text style={styles.fieldLabel}>Select Area</Text>

          <Pressable
            style={styles.filterSelector}
            onPress={() =>
              setActiveDropdown(activeDropdown === 'area' ? null : 'area')
            }
          >
            <Ionicons name="location-outline" size={19} color={colors.secondary} />
            <Text style={styles.filterSelectorText}>{selectedArea}</Text>
            <Ionicons
              name={activeDropdown === 'area' ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={colors.secondary}
            />
          </Pressable>

          {activeDropdown === 'area' && (
            <View style={styles.dropdownOptions}>
              {areas.map((area) => (
                <Pressable
                  key={area}
                  style={styles.dropdownOption}
                  onPress={() => {
                    setSelectedArea(area);
                    setActiveDropdown(null);
                  }}
                >
                  <Text
                    style={[
                      styles.dropdownOptionText,
                      selectedArea === area && styles.selectedOptionText,
                    ]}
                  >
                    {area}
                  </Text>
                  {selectedArea === area && (
                    <Ionicons name="checkmark" size={19} color={colors.secondary} />
                  )}
                </Pressable>
              ))}
            </View>
          )}

          <Pressable style={styles.clearButton} onPress={clearFilters}>
            <Ionicons name="refresh-outline" size={17} color={colors.secondary} />
            <Text style={styles.clearButtonText}>Clear Filters</Text>
          </Pressable>
        </View>

        <View style={styles.resultsSection}>
          <View style={styles.resultsHeading}>
            <View>
              <Text style={styles.resultsTitle}>Available Prices</Text>
              <Text style={styles.resultsSubtitle}>
                {filteredProducts.length} price reports found
              </Text>
            </View>
            <View style={styles.resultCount}>
              <Text style={styles.resultCountText}>{filteredProducts.length}</Text>
            </View>
          </View>

          {filteredProducts.length > 0 ? (
            filteredProducts.map((product) => (
              <View key={product.id} style={styles.productCard}>
                <View style={styles.productTop}>
                  <View style={styles.productIcon}>
                    <MaterialCommunityIcons
                      name={getCategoryIcon(product.category)}
                      size={25}
                      color={colors.secondary}
                    />
                  </View>
                  <View style={styles.productDetails}>
                    <Text style={styles.productName}>{product.name}</Text>
                    <Text style={styles.productUnit}>{product.unit}</Text>
                    <Text style={styles.productCategory}>{product.category}</Text>
                  </View>
                  <View style={styles.productPriceContainer}>
                    <Text style={styles.productPrice}>
                      Rs. {product.price.toLocaleString('en-PK')}
                    </Text>
                    <Text style={styles.priceUnit}>per {product.unit}</Text>
                  </View>
                </View>

                <View style={styles.productDivider} />

                <View style={styles.shopDetails}>
                  <View style={styles.shopInfo}>
                    <Ionicons
                      name="storefront-outline"
                      size={17}
                      color={colors.textSecondary}
                    />
                    <Text style={styles.shopText}>{product.shop}</Text>
                  </View>
                  <View style={styles.shopInfo}>
                    <Ionicons
                      name="location-outline"
                      size={16}
                      color={colors.textSecondary}
                    />
                    <Text style={styles.shopText}>{product.area}</Text>
                  </View>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name="search-outline"
                  size={35}
                  color={colors.secondary}
                />
              </View>
              <Text style={styles.emptyTitle}>No Products Found</Text>
              <Text style={styles.emptyDescription}>
                Try another product name or change your filters to see available prices.
              </Text>
              <Pressable style={styles.emptyButton} onPress={clearFilters}>
                <Text style={styles.emptyButtonText}>Clear Filters</Text>
              </Pressable>
            </View>
          )}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerLogo}>
            MolTol<Text style={styles.brandDot}>.</Text>
          </Text>
          <Text style={styles.footerText}>
            Together, making local market prices more transparent.
          </Text>
          <Text style={styles.copyright}>© 2026 MolTol. All rights reserved.</Text>
        </View>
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
    alignItems: 'center',
    paddingBottom: Spacing.five,
  },
  header: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    backgroundColor: colors.white,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: {
    fontSize: 27,
    fontWeight: '800',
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
  headerIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageHeading: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.three,
  },
  pageTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: colors.primary,
  },
  pageDescription: {
    fontSize: 13,
    lineHeight: 20,
    color: colors.textSecondary,
    marginTop: 7,
  },
  filterCard: {
    width: '92%',
    maxWidth: MaxContentWidth,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: Spacing.three,
  },
  filterTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.primary,
    marginBottom: Spacing.three,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    borderRadius: 9,
    paddingHorizontal: 12,
    minHeight: 48,
    gap: 9,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
    paddingVertical: 10,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    marginTop: Spacing.three,
    marginBottom: 8,
  },
  filterSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    paddingHorizontal: 12,
    minHeight: 47,
    gap: 10,
  },
  filterSelectorText: {
    flex: 1,
    fontSize: 13,
    color: colors.text,
    fontWeight: '600',
  },
  dropdownOptions: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    marginTop: 5,
    overflow: 'hidden',
  },
  dropdownOption: {
    minHeight: 43,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  dropdownOptionText: {
    fontSize: 12,
    color: colors.text,
  },
  selectedOptionText: {
    color: colors.secondary,
    fontWeight: '700',
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: Spacing.three,
    paddingVertical: 10,
  },
  clearButtonText: {
    color: colors.secondary,
    fontSize: 13,
    fontWeight: '700',
  },
  resultsSection: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
  },
  resultsHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  resultsTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primary,
  },
  resultsSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
  resultCount: {
    minWidth: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  resultCountText: {
    color: colors.secondary,
    fontWeight: '800',
    fontSize: 14,
  },
  productCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  productTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  productIcon: {
    width: 45,
    height: 45,
    borderRadius: 11,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  productDetails: {
    flex: 1,
  },
  productName: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
  },
  productUnit: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 3,
  },
  productCategory: {
    fontSize: 10,
    color: colors.secondary,
    marginTop: 5,
    fontWeight: '600',
  },
  productPriceContainer: {
    alignItems: 'flex-end',
    marginLeft: 5,
  },
  productPrice: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.secondary,
  },
  priceUnit: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 4,
  },
  productDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 12,
  },
  shopDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  shopInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  shopText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  emptyState: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    alignItems: 'center',
    padding: Spacing.four,
  },
  emptyIcon: {
    width: 65,
    height: 65,
    borderRadius: 20,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.primary,
    marginTop: Spacing.three,
  },
  emptyDescription: {
    fontSize: 12,
    lineHeight: 19,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 7,
  },
  emptyButton: {
    backgroundColor: colors.secondary,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 8,
    marginTop: Spacing.three,
  },
  emptyButtonText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 12,
  },
  footer: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
  },
  footerLogo: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
  },
  footerText: {
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 7,
  },
  copyright: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 12,
  },
});
