
import { Ionicons } from '@expo/vector-icons';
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
  'Johar Town',
  'Model Town',
  'Garden Town',
  'Township',
  'Gulberg',
  'Faisal Town',
  'Wapda Town',
];

export default function ChooseAreaScreen() {
  const router = useRouter();
  const [selectedArea, setSelectedArea] = useState('Johar Town');

  const confirmArea = () => {
    router.replace({
      pathname: '/',
      params: { area: selectedArea },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={23} color={colors.primary} />
          </Pressable>

          <Text style={styles.headerTitle}>Choose Area</Text>

          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.intro}>
            <View style={styles.locationIcon}>
              <Ionicons
                name="location-outline"
                size={30}
                color={colors.secondary}
              />
            </View>

            <Text style={styles.title}>Select Your Area</Text>

            <Text style={styles.description}>
              Choose your neighbourhood to see grocery prices from nearby shops.
            </Text>
          </View>

          <View style={styles.areaList}>
            {areas.map((area) => {
              const isSelected = selectedArea === area;

              return (
                <Pressable
                  key={area}
                  style={[
                    styles.areaItem,
                    isSelected && styles.selectedAreaItem,
                  ]}
                  onPress={() => setSelectedArea(area)}
                >
                  <View style={styles.areaLeft}>
                    <Ionicons
                      name="location-outline"
                      size={21}
                      color={isSelected ? colors.secondary : colors.textSecondary}
                    />

                    <Text
                      style={[
                        styles.areaName,
                        isSelected && styles.selectedAreaName,
                      ]}
                    >
                      {area}
                    </Text>
                  </View>

                  <Ionicons
                    name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                    size={21}
                    color={isSelected ? colors.secondary : colors.muted}
                  />
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <View style={styles.bottomSection}>
          <Pressable style={styles.continueButton} onPress={confirmArea}>
            <Text style={styles.continueButtonText}>Continue</Text>
            <Ionicons
              name="arrow-forward"
              size={19}
              color={colors.white}
            />
          </Pressable>
        </View>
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
  scrollView: {
    flex: 1,
    width: '100%',
  },
  header: {
    alignSelf: 'stretch',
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
  content: {
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.five,
  },
  intro: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignItems: 'center',
    marginBottom: Spacing.four,
  },
  locationIcon: {
    width: 65,
    height: 65,
    borderRadius: 20,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.three,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
    textAlign: 'center',
  },
  description: {
    width: '100%',
    fontSize: 13,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
  },
  areaList: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: 10,
  },
  areaItem: {
    width: '100%',
    minHeight: 57,
    paddingHorizontal: 15,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectedAreaItem: {
    borderColor: colors.secondary,
    backgroundColor: colors.lightBlue,
  },
  areaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 1,
  },
  areaName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  selectedAreaName: {
    color: colors.secondary,
    fontWeight: '800',
  },
  bottomSection: {
    alignSelf: 'stretch',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    backgroundColor: colors.white,
  },
  continueButton: {
    width: '100%',
    backgroundColor: colors.secondary,
    borderRadius: 9,
    minHeight: 49,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  continueButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
