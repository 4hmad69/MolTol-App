
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, MaxContentWidth, Spacing } from '@/constants/theme';

const colors = Colors.light;

const categories = [
  {
    name: 'Flour & Grains',
    icon: 'barley',
    item: 'Wheat Flour',
  },
  {
    name: 'Cooking Essentials',
    icon: 'pot-steam-outline',
    item: 'Cooking Oil',
  },
  {
    name: 'Dairy & Eggs',
    icon: 'cow',
    item: 'Fresh Milk',
  },
  {
    name: 'Fruits & Vegetables',
    icon: 'food-apple-outline',
    item: 'Bananas',
  },
  {
    name: 'Meat & Poultry',
    icon: 'food-drumstick-outline',
    item: 'Chicken',
  },
  {
    name: 'Beverages',
    icon: 'cup-water',
    item: 'Mineral Water',
  },
  {
    name: 'Household Items',
    icon: 'spray-bottle',
    item: 'Dishwashing Liquid',
  },
] as const;

const featuredPrices = [
  {
    name: 'Wheat Flour',
    unit: '1 kg',
    price: 'Rs. 160',
  },
  {
    name: 'Sugar',
    unit: '1 kg',
    price: 'Rs. 175',
  },
  {
    name: 'Cooking Oil',
    unit: '1 litre',
    price: 'Rs. 540',
  },
  {
    name: 'Basmati Rice',
    unit: '1 kg',
    price: 'Rs. 320',
  },
  {
    name: 'Fresh Milk',
    unit: '1 litre',
    price: 'Rs. 230',
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const { area } = useLocalSearchParams<{ area?: string }>();
  const [selectedArea, setSelectedArea] = useState(area || 'Johar Town');

  useEffect(() => {
    if (area) {
      setSelectedArea(area);
    }
  }, [area]);

  const openChooseArea = () => {
    router.push('/choose-area');
  };

  const openItemPrices = (itemName: string) => {
    router.push({
      pathname: '/item-prices',
      params: {
        item: itemName,
        area: selectedArea,
      },
    });
  };

  const openReportPrice = () => {
    router.push({
      pathname: '/report-price',
      params: {
        area: selectedArea,
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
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

          <Pressable
            style={styles.areaSelector}
            onPress={openChooseArea}
          >
            <Ionicons
              name="location-outline"
              size={21}
              color={colors.secondary}
              style={styles.areaSelectorIcon}
            />

            <Text style={styles.areaSelectorText}>{selectedArea}</Text>

            <Ionicons
              name="chevron-down"
              size={22}
              color={colors.secondary}
            />
          </Pressable>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeadingRow}>
            <View>
              <Text style={styles.sectionTitle}>Categories</Text>
              <Text style={styles.sectionSubtitle}>
                Browse prices by grocery category.
              </Text>
            </View>
          </View>

          <View style={styles.categoryGrid}>
            {categories.map((category) => (
              <Pressable
                key={category.name}
                style={styles.categoryCard}
                onPress={() => openItemPrices(category.item)}
              >
                <View style={styles.categoryIcon}>
                  <MaterialCommunityIcons
                    name={category.icon}
                    size={29}
                    color={colors.secondary}
                  />
                </View>

                <Text style={styles.categoryName}>
                  {category.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeadingRow}>
            <View>
              <Text style={styles.sectionTitle}>Grocery Prices</Text>
              <Text style={styles.sectionSubtitle}>
                Usual prices in {selectedArea}.
              </Text>
            </View>
          </View>

          {featuredPrices.map((item) => (
            <Pressable
              key={item.name}
              style={styles.priceCard}
              onPress={() => openItemPrices(item.name)}
            >
              <View style={styles.priceInfo}>
                <Text style={styles.productName}>{item.name}</Text>
                <Text style={styles.productUnit}>{item.unit}</Text>
              </View>

              <View style={styles.priceRight}>
                <Text style={styles.priceLabel}>Usual price</Text>
                <Text style={styles.price}>{item.price}</Text>
                <Text style={styles.priceUnit}>per {item.unit}</Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textSecondary}
              />
            </Pressable>
          ))}

          <Pressable
            style={styles.primaryButton}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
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
  locationIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  areaSection: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.four,
  },
  section: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primary,
  },
  sectionSubtitle: {
    fontSize: 12,
    lineHeight: 19,
    color: colors.textSecondary,
    marginTop: 5,
  },
  areaSelector: {
    flexDirection: 'row',
    alignItems: 'center',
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
    fontWeight: '600',
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 11,
  },
  categoryCard: {
    width: '48%',
    minHeight: 115,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  categoryIcon: {
    width: 49,
    height: 49,
    borderRadius: 14,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 9,
  },
  categoryName: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    textAlign: 'center',
  },
  priceCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceInfo: {
    flex: 1,
    paddingRight: 8,
  },
  productName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  productUnit: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 3,
  },
  priceRight: {
    alignItems: 'flex-end',
    marginRight: 10,
  },
  priceLabel: {
    fontSize: 10,
    color: colors.textSecondary,
  },
  price: {
    fontSize: 18,
    fontWeight: '800',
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: Spacing.three,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
