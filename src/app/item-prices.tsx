
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';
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

const products = {
  'Wheat Flour': {
    unit: '1 kg',
    usualPrice: 160,
    reportCount: 8,
    shops: [
      { name: 'Al Madina Store', price: 155, reports: 5 },
      { name: 'Local Grocery Store', price: 160, reports: 6 },
      { name: 'Fresh Mart', price: 165, reports: 4 },
      { name: 'City General Store', price: 190, reports: 3 },
    ],
  },
  Sugar: {
    unit: '1 kg',
    usualPrice: 175,
    reportCount: 7,
    shops: [
      { name: 'Al Madina Store', price: 170, reports: 5 },
      { name: 'Fresh Mart', price: 175, reports: 4 },
      { name: 'City General Store', price: 185, reports: 3 },
    ],
  },
  'Cooking Oil': {
    unit: '1 litre',
    usualPrice: 540,
    reportCount: 9,
    shops: [
      { name: 'Local Grocery Store', price: 525, reports: 5 },
      { name: 'Fresh Mart', price: 540, reports: 6 },
      { name: 'Al Madina Store', price: 630, reports: 4 },
    ],
  },
  'Basmati Rice': {
    unit: '1 kg',
    usualPrice: 320,
    reportCount: 6,
    shops: [
      { name: 'City General Store', price: 310, reports: 4 },
      { name: 'Al Madina Store', price: 320, reports: 5 },
      { name: 'Fresh Mart', price: 335, reports: 3 },
    ],
  },
  'Fresh Milk': {
    unit: '1 litre',
    usualPrice: 230,
    reportCount: 2,
    shops: [
      { name: 'Local Grocery Store', price: 230, reports: 2 },
      { name: 'Fresh Mart', price: 240, reports: 1 },
    ],
  },
};

type ProductName = keyof typeof products;

export default function ItemPricesScreen() {
  const router = useRouter();

  const { item, area } = useLocalSearchParams<{
    item?: string;
    area?: string;
  }>();

  const productName = (
    item && item in products ? item : 'Wheat Flour'
  ) as ProductName;

  const product = products[productName];

  const sortedShops = useMemo(
    () => [...product.shops].sort((a, b) => a.price - b.price),
    [product]
  );

  const hasEnoughReports = product.reportCount >= 3;

  const formatPrice = (price: number) =>
    `Rs. ${price.toLocaleString('en-PK')}`;

  const isAboveUsualPrice = (shop: (typeof product.shops)[number]) =>
    shop.reports >= 3 &&
    hasEnoughReports &&
    shop.price > product.usualPrice * 1.15;

  const handleReportPrice = () => {
    router.push({
      pathname: '/report-price',
      params: {
        item: productName,
        area: area || 'All Areas',
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={23} color={colors.primary} />
          </Pressable>

          <Text style={styles.headerTitle}>Item Prices</Text>

          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.productHeading}>
            <View style={styles.productIcon}>
              <Ionicons
                name="basket-outline"
                size={30}
                color={colors.secondary}
              />
            </View>

            <Text style={styles.productName}>{productName}</Text>

            <Text style={styles.productUnit}>Price per {product.unit}</Text>

            <View style={styles.areaBadge}>
              <Ionicons
                name="location-outline"
                size={15}
                color={colors.secondary}
              />
              <Text style={styles.areaBadgeText}>{area || 'All Areas'}</Text>
            </View>
          </View>

          <View style={styles.usualPriceCard}>
            <Text style={styles.usualPriceLabel}>Usual Price</Text>

            {hasEnoughReports ? (
              <>
                <Text style={styles.usualPrice}>
                  {formatPrice(product.usualPrice)}
                </Text>
                <Text style={styles.usualPriceUnit}>
                  per {product.unit}
                </Text>
              </>
            ) : (
              <Text style={styles.notEnoughText}>
                Not enough reports yet
              </Text>
            )}

            <View style={styles.reportCountRow}>
              <Ionicons
                name="document-text-outline"
                size={16}
                color={colors.textSecondary}
              />
              <Text style={styles.reportCountText}>
                Based on {product.reportCount} reports
              </Text>
            </View>
          </View>

          <View style={styles.shopSection}>
            <View style={styles.sectionHeading}>
              <View>
                <Text style={styles.sectionTitle}>Compare Shops</Text>
                <Text style={styles.sectionSubtitle}>
                  Latest prices, cheapest first
                </Text>
              </View>

              <View style={styles.shopCountBadge}>
                <Text style={styles.shopCountText}>
                  {sortedShops.length} shops
                </Text>
              </View>
            </View>

            {sortedShops.length > 0 ? (
              sortedShops.map((shop, index) => {
                const flagged = isAboveUsualPrice(shop);

                return (
                  <View key={shop.name} style={styles.shopCard}>
                    <View style={styles.shopTop}>
                      <View style={styles.shopIcon}>
                        <Ionicons
                          name="storefront-outline"
                          size={23}
                          color={colors.secondary}
                        />
                      </View>

                      <View style={styles.shopDetails}>
                        <Text style={styles.shopName}>{shop.name}</Text>
                        <Text style={styles.shopReportCount}>
                          {shop.reports} recent reports
                        </Text>
                      </View>

                      <View style={styles.shopPriceContainer}>
                        <Text style={styles.shopPrice}>
                          {formatPrice(shop.price)}
                        </Text>
                        <Text style={styles.shopPriceUnit}>
                          per {product.unit}
                        </Text>
                      </View>
                    </View>

                    {flagged && (
                      <View style={styles.warningLabel}>
                        <Ionicons
                          name="alert-circle-outline"
                          size={15}
                          color="#B42318"
                        />
                        <Text style={styles.warningText}>
                          Above usual price
                        </Text>
                      </View>
                    )}

                    {index === 0 && (
                      <View style={styles.cheapestLabel}>
                        <Ionicons
                          name="checkmark-circle-outline"
                          size={15}
                          color="#187443"
                        />
                        <Text style={styles.cheapestText}>
                          Cheapest shop
                        </Text>
                      </View>
                    )}
                  </View>
                );
              })
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>
                  No reports yet for this item in this area
                </Text>
              </View>
            )}
          </View>

          <Pressable
            style={styles.reportButton}
            onPress={handleReportPrice}
          >
            <Ionicons name="add-circle-outline" size={20} color={colors.white} />
            <Text style={styles.reportButtonText}>Report a Price</Text>
          </Pressable>

          <View style={styles.footer}>
            <Text style={styles.footerLogo}>
              MolTol<Text style={styles.brandDot}>.</Text>
            </Text>
            <Text style={styles.footerText}>
              Together, making local market prices more transparent.
            </Text>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    alignItems: 'stretch',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    backgroundColor: colors.white,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primary,
  },
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
    width: '100%',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.five,
  },
  productHeading: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignItems: 'center',
    marginBottom: Spacing.four,
  },
  productIcon: {
    width: 65,
    height: 65,
    borderRadius: 19,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  productName: {
    fontSize: 23,
    fontWeight: '800',
    color: colors.primary,
    textAlign: 'center',
  },
  productUnit: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 5,
  },
  areaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.lightBlue,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 12,
  },
  areaBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.secondary,
  },
  usualPriceCard: {
    width: '100%',
    maxWidth: MaxContentWidth,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: Spacing.four,
    alignItems: 'center',
  },
  usualPriceLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  usualPrice: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.secondary,
    marginTop: 10,
  },
  usualPriceUnit: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 3,
  },
  notEnoughText: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.muted,
    textAlign: 'center',
    marginTop: 17,
  },
  reportCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 15,
  },
  reportCountText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  shopSection: {
    width: '100%',
    maxWidth: MaxContentWidth,
    marginTop: Spacing.four,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.three,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primary,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
  shopCountBadge: {
    backgroundColor: colors.lightBlue,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
  },
  shopCountText: {
    fontSize: 11,
    color: colors.secondary,
    fontWeight: '700',
  },
  shopCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 11,
  },
  shopTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shopIcon: {
    width: 43,
    height: 43,
    borderRadius: 11,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  shopDetails: {
    flex: 1,
  },
  shopName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  shopReportCount: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 5,
  },
  shopPriceContainer: {
    alignItems: 'flex-end',
    marginLeft: 5,
  },
  shopPrice: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.secondary,
  },
  shopPriceUnit: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 4,
  },
  warningLabel: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FCE4E4',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 6,
    marginTop: 11,
  },
  warningText: {
    color: '#B42318',
    fontSize: 10,
    fontWeight: '700',
  },
  cheapestLabel: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#DDF5E7',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 6,
    marginTop: 11,
  },
  cheapestText: {
    color: '#187443',
    fontSize: 10,
    fontWeight: '700',
  },
  emptyState: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: Spacing.four,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  reportButton: {
    width: '100%',
    maxWidth: MaxContentWidth,
    backgroundColor: colors.secondary,
    borderRadius: 9,
    minHeight: 49,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: Spacing.four,
  },
  reportButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
  footer: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignItems: 'center',
    paddingTop: Spacing.five,
  },
  footerLogo: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
  },
  brandDot: {
    color: colors.accent,
  },
  footerText: {
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 7,
  },
});
    