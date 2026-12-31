
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, MaxContentWidth, Spacing } from '@/constants/theme';
import { defaultArea, getSingleParam } from '@/data';
import { fetchAreas, supabase } from '@/lib';

const colors = Colors.light;

export default function ChooseAreaScreen() {
  const router = useRouter();
  const { area } = useLocalSearchParams();
  const initialArea = getSingleParam(area, defaultArea.name);
  const [selectedArea, setSelectedArea] = useState(initialArea);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState(null);
  const latestRequestIdRef = useRef(0);

  useEffect(() => {
    if (initialArea) {
      setSelectedArea(initialArea);
    }
  }, [initialArea]);

  const loadAreas = useCallback(async () => {
    const requestId = latestRequestIdRef.current + 1;
    latestRequestIdRef.current = requestId;

    setLoading(true);
    setErrorMessage(null);
    try {
      const result = await fetchAreas(supabase);
      if (latestRequestIdRef.current !== requestId) {
        return;
      }
      if (result.error) {
        setAreas([]);
        setErrorMessage(result.errorMessage);
      } else {
        const loadedAreas = result.data;
        setAreas(loadedAreas);
        if (loadedAreas.length > 0) {
          setSelectedArea((current) =>
            loadedAreas.some((item) => item.name === current)
              ? current
              : loadedAreas[0].name
          );
        }
      }
    } catch {
      if (latestRequestIdRef.current !== requestId) {
        return;
      }
      setAreas([]);
      setErrorMessage('Could not load prices. Check your internet');
    } finally {
      if (latestRequestIdRef.current === requestId) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadAreas();
  }, [loadAreas]);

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

          {loading ? (
            <View style={styles.stateContainer}>
              <ActivityIndicator size="large" color={colors.secondary} />
              <Text style={styles.stateText}>Loading areas</Text>
            </View>
          ) : errorMessage ? (
            <View style={styles.errorCard}>
              <Ionicons
                name="cloud-offline-outline"
                size={28}
                color={colors.dangerText}
              />
              <Text style={styles.errorTitle}>{errorMessage}</Text>
              <Pressable style={styles.retryButton} onPress={loadAreas}>
                <Text style={styles.retryButtonText}>Try again</Text>
              </Pressable>
            </View>
          ) : areas.length === 0 ? (
            <View style={styles.errorCard}>
              <Ionicons
                name="location-outline"
                size={28}
                color={colors.textSecondary}
              />
              <Text style={styles.emptyAreasText}>
                No areas available right now.
              </Text>
            </View>
          ) : (
            <View style={styles.areaList}>
              {areas.map((areaItem) => {
                const isSelected = selectedArea === areaItem.name;

                return (
                  <Pressable
                    key={areaItem.id}
                    style={[
                      styles.areaItem,
                      isSelected && styles.selectedAreaItem,
                    ]}
                    onPress={() => setSelectedArea(areaItem.name)}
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
                        {areaItem.name}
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
          )}
        </ScrollView>

        <View style={styles.bottomSection}>
          <Pressable
            style={[
              styles.continueButton,
              (loading || Boolean(errorMessage) || areas.length === 0) &&
                styles.continueButtonDisabled,
            ]}
            disabled={loading || Boolean(errorMessage) || areas.length === 0}
            onPress={confirmArea}
          >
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
  continueButtonDisabled: {
    opacity: 0.6,
  },
  stateContainer: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingVertical: Spacing.six,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  stateText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  errorCard: {
    width: '100%',
    maxWidth: MaxContentWidth,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: Spacing.four,
    alignItems: 'center',
    gap: 12,
  },
  errorTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.dangerText,
    textAlign: 'center',
  },
  emptyAreasText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    textAlign: 'center',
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
    fontWeight: '700',
  },
});
