import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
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

const areas = [
  'All Areas',
  'Johar Town',
  'Model Town',
  'Garden Town',
  'Township',
];

const categories = [
  { name: 'Flour & Grains', icon: 'barley' },
  { name: 'Cooking Essentials', icon: 'pot-steam-outline' },
  { name: 'Dairy & Eggs', icon: 'cow' },
  { name: 'Fruits & Vegetables', icon: 'food-apple-outline' },
  { name: 'Meat & Poultry', icon: 'food-drumstick-outline' },
  { name: 'Beverages', icon: 'cup-water' },
  { name: 'Household Items', icon: 'spray-bottle' },
];

const featuredPrices = [
  {
    name: 'Wheat Flour',
    unit: '1 kg',
    shop: 'Local Grocery Store',
    area: 'Johar Town',
    price: 'Rs. 160',
  },
  {
    name: 'Sugar',
    unit: '1 kg',
    shop: 'Al Madina Store',
    area: 'Model Town',
    price: 'Rs. 175',
  },
  {
    name: 'Cooking Oil',
    unit: '1 litre',
    shop: 'Fresh Mart',
    area: 'Garden Town',
    price: 'Rs. 540',
  },
  {
    name: 'Basmati Rice',
    unit: '1 kg',
    shop: 'City General Store',
    area: 'Township',
    price: 'Rs. 320',
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const [selectedArea, setSelectedArea] = useState('All Areas');
  const [showAreas, setShowAreas] = useState(false);

  const openCompare = () => {
    router.navigate('/explore');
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

        <View style={styles.hero}>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>
              SMART SHOPPING STARTS HERE
            </Text>
          </View>

          <Text style={styles.heroTitle}>
            Compare Prices.{'\n'}
            <Text style={styles.heroTitleBlue}>Shop Smarter.</Text>
          </Text>

          <Text style={styles.heroDescription}>
            Find and compare everyday grocery prices from local markets. Make
            informed shopping decisions and get better value for your money.
          </Text>

          <Pressable style={styles.primaryButton} onPress={openCompare}>
            <Text style={styles.primaryButtonText}>Explore Prices</Text>
            <Ionicons
              name="arrow-forward-outline"
              size={19}
              color={colors.white}
            />
          </Pressable>

          <Text style={styles.heroFootnote}>
            Compare everyday essentials across local shops
          </Text>
        </View>

        <View style={styles.areaSection}>
          <Text style={styles.sectionTitle}>Find Prices Near You</Text>
          <Text style={styles.sectionSubtitle}>
            Choose your area to explore local market prices.
          </Text>

          <Pressable
            style={styles.areaSelector}
            onPress={() => setShowAreas(!showAreas)}
          >
            <Ionicons
              name="location-outline"
              size={21}
              color={colors.secondary}
              style={styles.areaSelectorIcon}
            />

            <Text style={styles.areaSelectorText}>{selectedArea}</Text>

            <Ionicons
              name={showAreas ? 'chevron-up' : 'chevron-down'}
              size={22}
              color={colors.secondary}
            />
          </Pressable>

          {showAreas && (
            <View style={styles.areaOptions}>
              {areas.map((area) => (
                <Pressable
                  key={area}
                  style={styles.areaOption}
                  onPress={() => {
                    setSelectedArea(area);
                    setShowAreas(false);
                  }}
                >
                  <Text
                    style={[
                      styles.areaOptionText,
                      selectedArea === area && styles.selectedAreaText,
                    ]}
                  >
                    {area}
                  </Text>

                  {selectedArea === area && (
                    <Ionicons
                      name="checkmark-circle"
                      size={19}
                      color={colors.secondary}
                    />
                  )}
                </Pressable>
              ))}
            </View>
          )}

          <Pressable style={styles.outlineButton} onPress={openCompare}>
            <Text style={styles.outlineButtonText}>Explore Market Prices</Text>
            <Ionicons
              name="arrow-forward-outline"
              size={18}
              color={colors.secondary}
            />
          </Pressable>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeadingRow}>
            <View>
              <Text style={styles.sectionTitle}>Explore Categories</Text>
              <Text style={styles.sectionSubtitle}>
                Find prices by product category.
              </Text>
            </View>

            <Pressable onPress={openCompare}>
              <Text style={styles.seeAll}>See all</Text>
            </Pressable>
          </View>

          <View style={styles.categoryGrid}>
            {categories.map((category) => (
              <Pressable
                key={category.name}
                style={styles.categoryCard}
                onPress={openCompare}
              >
                <View style={styles.categoryIcon}>
                  <MaterialCommunityIcons
                    name={
                      category.icon as keyof typeof MaterialCommunityIcons.glyphMap
                    }
                    size={27}
                    color={colors.secondary}
                  />
                </View>

                <Text style={styles.categoryName}>{category.name}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeadingRow}>
            <View>
              <Text style={styles.sectionTitle}>Compare Local Prices</Text>
              <Text style={styles.sectionSubtitle}>
                Everyday essentials from local shops.
              </Text>
            </View>

            <Pressable onPress={openCompare}>
              <Text style={styles.seeAll}>View all</Text>
            </Pressable>
          </View>

          {featuredPrices.map((item) => (
            <Pressable
              key={item.name}
              style={styles.priceCard}
              onPress={openCompare}
            >
              <View style={styles.priceInfo}>
                <Text style={styles.productName}>{item.name}</Text>
                <Text style={styles.productUnit}>{item.unit}</Text>
                <Text style={styles.shopName}>{item.shop}</Text>

                <View style={styles.shopAreaRow}>
                  <Ionicons
                    name="location-outline"
                    size={14}
                    color={colors.textSecondary}
                  />
                  <Text style={styles.shopArea}>{item.area}</Text>
                </View>
              </View>

              <View style={styles.priceRight}>
                <Text style={styles.price}>{item.price}</Text>
                <Text style={styles.priceUnit}>per {item.unit}</Text>
              </View>
            </Pressable>
          ))}

          <Pressable style={styles.primaryButton} onPress={openCompare}>
            <Text style={styles.primaryButtonText}>Compare All Prices</Text>
            <Ionicons
              name="arrow-forward-outline"
              size={19}
              color={colors.white}
            />
          </Pressable>
        </View>

        <View style={styles.joinCard}>
          <Text style={styles.joinTitle}>Help Your Community</Text>
          <Text style={styles.joinDescription}>
            Join MolTol and share local grocery prices to help everyone shop
            smarter.
          </Text>

          <Pressable
            style={styles.joinButton}
            onPress={() => router.push('/login')}
          >
            <Text style={styles.joinButtonText}>Join MolTol</Text>
            <Ionicons
              name="arrow-forward-outline"
              size={17}
              color={colors.primary}
            />
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerLogo}>
            MolTol<Text style={styles.brandDot}>.</Text>
          </Text>
          <Text style={styles.footerText}>
            Together, making local market prices more transparent.
          </Text>
          <Text style={styles.copyright}>
            © 2026 MolTol. All rights reserved.
          </Text>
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
  hero: {
    width: '100%',
    maxWidth: MaxContentWidth,
    backgroundColor: colors.lightBlue,
    paddingHorizontal: Spacing.four,
    paddingVertical: 38,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    marginBottom: Spacing.three,
  },
  heroBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.secondary,
    letterSpacing: 0.6,
  },
  heroTitle: {
    fontSize: 35,
    lineHeight: 43,
    fontWeight: '800',
    color: colors.primary,
  },
  heroTitleBlue: {
    color: colors.secondary,
  },
  heroDescription: {
    fontSize: 14,
    lineHeight: 23,
    color: colors.textSecondary,
    marginTop: Spacing.three,
    marginBottom: Spacing.four,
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
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  heroFootnote: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: Spacing.three,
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
  areaOptions: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    marginTop: 5,
    overflow: 'hidden',
  },
  areaOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  areaOptionText: {
    color: colors.text,
    fontSize: 13,
  },
  selectedAreaText: {
    color: colors.secondary,
    fontWeight: '700',
  },
  outlineButton: {
    borderWidth: 1,
    borderColor: colors.secondary,
    padding: 13,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: Spacing.three,
  },
  outlineButtonText: {
    color: colors.secondary,
    fontWeight: '700',
    fontSize: 13,
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  seeAll: {
    color: colors.secondary,
    fontSize: 12,
    fontWeight: '700',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  categoryCard: {
    width: '48%',
    minHeight: 112,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 13,
    justifyContent: 'center',
  },
  categoryIcon: {
    width: 45,
    height: 45,
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 9,
  },
  categoryName: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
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
  shopName: {
    fontSize: 12,
    color: colors.text,
    marginTop: 9,
  },
  shopAreaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 4,
  },
  shopArea: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  priceRight: {
    alignItems: 'flex-end',
  },
  price: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.secondary,
  },
  priceUnit: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 4,
  },
  joinCard: {
    width: '92%',
    maxWidth: MaxContentWidth,
    backgroundColor: colors.primary,
    borderRadius: 14,
    padding: Spacing.four,
    marginTop: Spacing.three,
  },
  joinTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.white,
  },
  joinDescription: {
    fontSize: 13,
    lineHeight: 21,
    color: '#D3DFED',
    marginTop: 9,
    marginBottom: Spacing.three,
  },
  joinButton: {
    backgroundColor: colors.accent,
    alignSelf: 'flex-start',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  joinButtonText: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 13,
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