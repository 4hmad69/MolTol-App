import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import SearchBar from '@/components/SearchBar';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateCard';
import {
  Colors,
  MaxContentWidth,
  Radii,
  Shadows,
  Spacing,
  TouchTarget,
  Typography,
} from '@/constants/theme';
import { useArea } from '@/contexts/AreaContext';
import {
  ALL_AREAS_DESCRIPTION,
  ALL_AREAS_NAME,
  defaultArea,
  getSingleParam,
  isAllAreasSelection,
} from '@/data';
import { fetchAreas, supabase } from '@/lib';

const colors = Colors.light;
const ALLOWED_RETURN_PATHS = new Set(['/report', '/report-price']);

export default function ChooseAreaScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { area, returnTo, item } = useLocalSearchParams();
  const { selectedArea: contextArea, setArea: setContextArea } = useArea();

  const returnToParam = getSingleParam(returnTo);
  const itemParam = getSingleParam(item);
  const isForReport = ALLOWED_RETURN_PATHS.has(returnToParam);

  const areaParam = getSingleParam(area);
  const initialSelectionRaw = areaParam || contextArea || defaultArea.name;
  const initialArea =
    isForReport && isAllAreasSelection(initialSelectionRaw)
      ? defaultArea.name
      : isAllAreasSelection(initialSelectionRaw)
        ? ALL_AREAS_NAME
        : initialSelectionRaw;

  const [selectedArea, setSelectedArea] = useState(initialArea);
  const [searchQuery, setSearchQuery] = useState('');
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
          setSelectedArea((current) => {
            if (!isForReport && isAllAreasSelection(current)) {
              return ALL_AREAS_NAME;
            }
            return loadedAreas.some((areaItem) => areaItem.name === current)
              ? current
              : loadedAreas[0].name;
          });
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
  }, [isForReport]);

  useEffect(() => {
    loadAreas();
  }, [loadAreas]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const showAllAreasOption =
    !isForReport &&
    (!normalizedQuery ||
      ALL_AREAS_NAME.toLowerCase().includes(normalizedQuery) ||
      ALL_AREAS_DESCRIPTION.toLowerCase().includes(normalizedQuery));

  const filteredAreas = useMemo(() => {
    if (!normalizedQuery) {
      return areas;
    }
    return areas.filter((areaItem) =>
      areaItem.name.toLowerCase().includes(normalizedQuery)
    );
  }, [areas, normalizedQuery]);

  const isAllAreasSelected = !isForReport && isAllAreasSelection(selectedArea);

  const confirmArea = () => {
    if (isForReport) {
      if (isAllAreasSelection(selectedArea)) {
        return;
      }
      setContextArea(selectedArea);
      const params = { area: selectedArea };
      if (itemParam) {
        params.item = itemParam;
      }
      router.replace({
        pathname: returnToParam,
        params,
      });
      return;
    }

    setContextArea(selectedArea);
    router.replace({
      pathname: '/',
      params: { area: selectedArea },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.container}>
          <View style={styles.headerOuter}>
            <View style={styles.headerInner}>
              <View style={styles.headerRow}>
                <Pressable
                  style={({ pressed }) => [
                    styles.backButton,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => router.back()}
                  accessibilityRole="button"
                  accessibilityLabel="Go back"
                >
                  <Ionicons
                    name="arrow-back"
                    size={21}
                    color={colors.primary}
                  />
                </Pressable>

                <View style={styles.headerTextWrap}>
                  <Text style={styles.headerTitle}>Choose Area</Text>
                  <Text style={styles.headerSubtitle}>
                    {isForReport
                      ? 'Select a real neighbourhood for your report'
                      : 'Browse one neighbourhood or All Areas'}
                  </Text>
                </View>

                <View style={styles.headerSpacer} />
              </View>

              {!loading && !errorMessage && areas.length > 0 ? (
                <SearchBar
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search neighbourhood..."
                  accessibilityLabel="Search neighbourhoods"
                />
              ) : null}
            </View>
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {loading ? (
              <LoadingState message="Loading areas" />
            ) : errorMessage ? (
              <ErrorState
                title={errorMessage}
                onRetry={loadAreas}
                retryLabel="Try again"
              />
            ) : areas.length === 0 ? (
              <EmptyState
                icon="location-outline"
                title="No areas available right now"
                description="Please check back shortly or tap Try again."
                actionLabel="Try again"
                onAction={loadAreas}
              />
            ) : (
              <View style={styles.listWrapper}>
                {showAllAreasOption ? (
                  <Pressable
                    style={({ pressed }) => [
                      styles.allAreasCard,
                      Shadows?.card,
                      isAllAreasSelected && styles.allAreasCardSelected,
                      pressed && styles.pressed,
                    ]}
                    onPress={() => setSelectedArea(ALL_AREAS_NAME)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isAllAreasSelected }}
                    accessibilityLabel={`${ALL_AREAS_NAME}. ${ALL_AREAS_DESCRIPTION}`}
                  >
                    <View
                      style={[
                        styles.allAreasIconBox,
                        isAllAreasSelected && styles.allAreasIconBoxSelected,
                      ]}
                    >
                      <Ionicons
                        name="globe-outline"
                        size={21}
                        color={
                          isAllAreasSelected ? colors.white : colors.primary
                        }
                      />
                    </View>

                    <View style={styles.areaCopy}>
                      <View style={styles.allAreasTitleRow}>
                        <Text
                          style={[
                            styles.allAreasTitle,
                            isAllAreasSelected && styles.areaNameSelected,
                          ]}
                        >
                          {ALL_AREAS_NAME}
                        </Text>
                        <View style={styles.scopeTag}>
                          <Text style={styles.scopeTagText}>Browse all</Text>
                        </View>
                      </View>
                      <Text style={styles.allAreasDesc}>
                        {ALL_AREAS_DESCRIPTION}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.radioCircle,
                        isAllAreasSelected && styles.radioCircleSelected,
                      ]}
                    >
                      {isAllAreasSelected ? (
                        <Ionicons
                          name="checkmark"
                          size={14}
                          color={colors.white}
                        />
                      ) : null}
                    </View>
                  </Pressable>
                ) : null}

                {isForReport ? (
                  <View style={styles.reportNotice}>
                    <Ionicons
                      name="information-circle-outline"
                      size={17}
                      color={colors.secondary}
                    />
                    <Text style={styles.reportNoticeText}>
                      Price reports and shops must belong to a specific
                      neighbourhood.
                    </Text>
                  </View>
                ) : null}

                <View style={styles.metaRow}>
                  <Text style={styles.metaLabel}>
                    {normalizedQuery
                      ? `${filteredAreas.length} matching neighbourhood${filteredAreas.length === 1 ? '' : 's'}`
                      : `${areas.length} neighbourhoods`}
                  </Text>

                  <View style={styles.selectedSummaryPill}>
                    <Ionicons
                      name="checkmark-circle"
                      size={14}
                      color={colors.secondary}
                    />
                    <Text
                      style={styles.selectedSummaryText}
                      numberOfLines={1}
                    >
                      {selectedArea}
                    </Text>
                  </View>
                </View>

                {filteredAreas.length > 0 ? (
                  <View
                    style={styles.areaList}
                    accessibilityRole="radiogroup"
                  >
                    {filteredAreas.map((areaItem) => {
                      const isSelected = selectedArea === areaItem.name;

                      return (
                        <Pressable
                          key={areaItem.id}
                          style={({ pressed }) => [
                            styles.areaCard,
                            Shadows?.card,
                            isSelected && styles.areaCardSelected,
                            pressed && styles.pressed,
                          ]}
                          onPress={() => setSelectedArea(areaItem.name)}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: isSelected }}
                          accessibilityLabel={
                            isSelected
                              ? `${areaItem.name}, selected neighbourhood`
                              : areaItem.name
                          }
                        >
                          <View
                            style={[
                              styles.areaIconBox,
                              isSelected && styles.areaIconBoxSelected,
                            ]}
                          >
                            <Ionicons
                              name={
                                isSelected ? 'location' : 'location-outline'
                              }
                              size={19}
                              color={
                                isSelected ? colors.white : colors.secondary
                              }
                            />
                          </View>

                          <View style={styles.areaCopy}>
                            <Text
                              style={[
                                styles.areaName,
                                isSelected && styles.areaNameSelected,
                              ]}
                            >
                              {areaItem.name}
                            </Text>
                            {isSelected ? (
                              <Text style={styles.areaSelectedHint}>
                                Selected neighbourhood
                              </Text>
                            ) : null}
                          </View>

                          <View
                            style={[
                              styles.radioCircle,
                              isSelected && styles.radioCircleSelected,
                            ]}
                          >
                            {isSelected ? (
                              <Ionicons
                                name="checkmark"
                                size={14}
                                color={colors.white}
                              />
                            ) : null}
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : !showAllAreasOption ? (
                  <EmptyState
                    icon="search-outline"
                    title="No neighbourhoods found"
                    description={`No area matches "${searchQuery.trim()}".`}
                    actionLabel="Clear search"
                    onAction={() => setSearchQuery('')}
                  />
                ) : null}
              </View>
            )}
          </ScrollView>

          <View style={styles.bottomOuter}>
            <View
              style={[
                styles.bottomInner,
                { paddingBottom: Math.max(insets.bottom, 13) },
              ]}
            >
              <Pressable
                style={({ pressed }) => [
                  styles.continueButton,
                  Shadows?.card,
                  (loading || Boolean(errorMessage) || areas.length === 0) &&
                    styles.continueButtonDisabled,
                  pressed && styles.pressed,
                ]}
                disabled={
                  loading || Boolean(errorMessage) || areas.length === 0
                }
                onPress={confirmArea}
                accessibilityRole="button"
                accessibilityLabel={`Continue to ${selectedArea}`}
              >
                <Text style={styles.continueButtonText} numberOfLines={1}>
                  Continue to {selectedArea}
                </Text>
                <Ionicons
                  name="arrow-forward"
                  size={18}
                  color={colors.white}
                />
              </Pressable>
            </View>
          </View>
        </View>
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
  container: {
    flex: 1,
  },
  headerOuter: {
    width: '100%',
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: 'center',
  },
  headerInner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.three,
    paddingVertical: 13,
    gap: 13,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two + 4,
  },
  backButton: {
    width: TouchTarget.min,
    height: TouchTarget.min,
    borderRadius: 12,
    backgroundColor: colors.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: Typography.title,
    fontWeight: '800',
    color: colors.primary,
  },
  headerSubtitle: {
    fontSize: Typography.caption,
    color: colors.mutedText,
    marginTop: Spacing.half,
  },
  headerSpacer: {
    width: TouchTarget.min,
  },
  scrollView: {
    flex: 1,
    width: '100%',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.four,
  },
  listWrapper: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: 12,
  },
  allAreasCard: {
    width: '100%',
    minHeight: 74,
    paddingHorizontal: 14,
    paddingVertical: 13,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.accent,
    borderRadius: Radii.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  allAreasCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.lightGreen,
  },
  allAreasIconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  allAreasIconBoxSelected: {
    backgroundColor: colors.primary,
  },
  allAreasTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  allAreasTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
  },
  scopeTag: {
    backgroundColor: colors.lightGreen,
    borderRadius: Radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  scopeTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  allAreasDesc: {
    fontSize: Typography.caption,
    color: colors.mutedText,
    marginTop: 2,
    lineHeight: 17,
  },
  reportNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.lightGreen,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: Radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  reportNoticeText: {
    flex: 1,
    fontSize: Typography.caption,
    fontWeight: '600',
    color: colors.primary,
    lineHeight: 17,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  metaLabel: {
    fontSize: Typography.caption,
    fontWeight: '600',
    color: colors.mutedText,
    ...Typography.tabularNums,
  },
  selectedSummaryPill: {
    maxWidth: '58%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    backgroundColor: colors.lightGreen,
    borderRadius: Radii.pill,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  selectedSummaryText: {
    fontSize: Typography.caption,
    fontWeight: '700',
    color: colors.primary,
    flexShrink: 1,
  },
  areaList: {
    gap: 10,
  },
  areaCard: {
    width: '100%',
    minHeight: 62,
    paddingHorizontal: 13,
    paddingVertical: 11,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 4,
  },
  areaCardSelected: {
    borderColor: colors.secondary,
    borderWidth: 1.5,
    backgroundColor: colors.lightGreen,
  },
  areaIconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: colors.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  areaIconBoxSelected: {
    backgroundColor: colors.secondary,
  },
  areaCopy: {
    flex: 1,
  },
  areaName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  areaNameSelected: {
    color: colors.primary,
    fontWeight: '800',
  },
  areaSelectedHint: {
    fontSize: Typography.caption,
    fontWeight: '600',
    color: colors.secondary,
    marginTop: Spacing.half,
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleSelected: {
    borderColor: colors.secondary,
    backgroundColor: colors.secondary,
  },
  bottomOuter: {
    width: '100%',
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: 'center',
  },
  bottomInner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.three,
    paddingTop: 13,
  },
  continueButton: {
    width: '100%',
    backgroundColor: colors.primary,
    borderRadius: Radii.md,
    minHeight: 50,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  continueButtonText: {
    color: colors.white,
    fontSize: Typography.body,
    fontWeight: '700',
    flexShrink: 1,
  },
  continueButtonDisabled: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.86,
  },
});
