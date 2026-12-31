import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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

import { LoadingState } from '@/components/StateCard';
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
import { useAuth } from '@/contexts/AuthContext';

const colors = Colors.light;
const ACCOUNT_MAX_WIDTH = Math.min(MaxContentWidth, 560);

export default function AccountScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    user,
    isAuthenticated,
    isAnonymous,
    loading: authLoading,
    signOut,
  } = useAuth();
  const { selectedArea, isAllAreas } = useArea();

  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState(null);

  const openLogin = () => {
    router.push({
      pathname: '/login',
      params: { redirect: '/account', area: selectedArea },
    });
  };

  const openSignup = () => {
    router.push({
      pathname: '/signup',
      params: { redirect: '/account', area: selectedArea },
    });
  };

  const openChooseArea = () => {
    router.push({
      pathname: '/choose-area',
      params: { area: selectedArea },
    });
  };

  const handleLogout = async () => {
    if (signingOut) {
      return;
    }
    setSigningOut(true);
    setLogoutError(null);
    try {
      const result = await signOut();
      if (!result.ok) {
        const message =
          result.errorMessage || 'Could not log out right now. Please try again.';
        setLogoutError(message);
        Alert.alert('Could not log out', message);
      }
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.headerOuter}>
        <View style={styles.headerInner}>
          <View>
            <Text style={styles.headerTitle}>Account</Text>
            <Text style={styles.headerSubtitle}>
              Manage your MolTol session
            </Text>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.areaChip,
              pressed && styles.pressed,
            ]}
            onPress={openChooseArea}
            accessibilityRole="button"
            accessibilityLabel={`Selected area scope ${selectedArea}. Tap to change.`}
          >
            <Ionicons
              name={isAllAreas ? 'globe-outline' : 'location'}
              size={14}
              color={colors.secondary}
            />
            <Text style={styles.areaChipText} numberOfLines={1}>
              {selectedArea}
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom + 24, Spacing.four) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.bodyWrapper}>
          {authLoading ? (
            <LoadingState message="Checking your account" />
          ) : isAuthenticated ? (
            <>
              <View style={[styles.card, Shadows?.card]}>
                <View style={styles.avatarBox}>
                  <Ionicons name="person" size={30} color={colors.white} />
                </View>

                <View style={styles.statusBadge}>
                  <Ionicons
                    name="checkmark-circle"
                    size={15}
                    color={colors.successText}
                  />
                  <Text style={styles.statusBadgeText}>Registered account</Text>
                </View>

                <Text style={styles.emailText} numberOfLines={2}>
                  {user?.email || 'Signed in'}
                </Text>

                <Text style={styles.description}>
                  You can browse prices, compare shops across neighbourhoods,
                  and submit verified local price reports.
                </Text>

                {logoutError ? (
                  <View style={styles.errorBanner} accessibilityRole="alert">
                    <Ionicons
                      name="alert-circle-outline"
                      size={18}
                      color={colors.dangerText}
                    />
                    <Text style={styles.errorBannerText}>{logoutError}</Text>
                  </View>
                ) : null}

                <Pressable
                  style={({ pressed }) => [
                    styles.logoutButton,
                    signingOut && styles.buttonDisabled,
                    pressed && styles.pressed,
                  ]}
                  onPress={handleLogout}
                  disabled={signingOut}
                  accessibilityRole="button"
                  accessibilityLabel="Log out of MolTol"
                  accessibilityState={{ disabled: signingOut, busy: signingOut }}
                >
                  {signingOut ? (
                    <>
                      <ActivityIndicator size="small" color={colors.dangerText} />
                      <Text style={styles.logoutButtonText}>Logging out...</Text>
                    </>
                  ) : (
                    <>
                      <Ionicons
                        name="log-out-outline"
                        size={19}
                        color={colors.dangerText}
                      />
                      <Text style={styles.logoutButtonText}>Log out</Text>
                    </>
                  )}
                </Pressable>
              </View>

              <View style={[styles.infoCard, Shadows?.card]}>
                <View style={styles.infoRow}>
                  <View style={styles.infoIconBox}>
                    <Ionicons
                      name={isAllAreas ? 'globe-outline' : 'location-outline'}
                      size={19}
                      color={colors.secondary}
                    />
                  </View>
                  <View style={styles.infoCopy}>
                    <Text style={styles.infoLabel}>Current browsing scope</Text>
                    <Text style={styles.infoValue}>{selectedArea}</Text>
                  </View>
                  <Pressable
                    onPress={openChooseArea}
                    style={({ pressed }) => [
                      styles.changeButton,
                      pressed && styles.pressed,
                    ]}
                    accessibilityRole="button"
                  >
                    <Text style={styles.changeButtonText}>Change</Text>
                  </Pressable>
                </View>
              </View>
            </>
          ) : (
            <View style={[styles.card, Shadows?.card]}>
              <View style={styles.guestAvatarBox}>
                <Ionicons
                  name="person-outline"
                  size={30}
                  color={colors.secondary}
                />
              </View>

              <Text style={styles.cardTitle}>Welcome to MolTol</Text>

              <Text style={styles.description}>
                Browsing grocery prices and comparing shops is open to everyone.
                Log in or create an account with your email to submit price
                reports.
              </Text>

              {isAnonymous ? (
                <View style={styles.guestBanner}>
                  <Ionicons
                    name="information-circle-outline"
                    size={18}
                    color={colors.secondary}
                  />
                  <Text style={styles.guestBannerText}>
                    You are currently in a guest session. A registered email
                    account is required to submit price reports.
                  </Text>
                </View>
              ) : null}

              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.pressed,
                ]}
                onPress={openLogin}
                accessibilityRole="button"
              >
                <Ionicons
                  name="log-in-outline"
                  size={19}
                  color={colors.white}
                />
                <Text style={styles.primaryButtonText}>Log in</Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.secondaryButton,
                  pressed && styles.pressed,
                ]}
                onPress={openSignup}
                accessibilityRole="button"
              >
                <Ionicons
                  name="person-add-outline"
                  size={18}
                  color={colors.primary}
                />
                <Text style={styles.secondaryButtonText}>Create account</Text>
              </Pressable>
            </View>
          )}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two + 4,
    paddingHorizontal: Spacing.three,
    paddingVertical: 13,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: -0.4,
  },
  headerSubtitle: {
    fontSize: Typography.caption,
    color: colors.mutedText,
    marginTop: 1,
  },
  areaChip: {
    maxWidth: '48%',
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.lightGreen,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  areaChipText: {
    fontSize: Typography.caption,
    fontWeight: '700',
    color: colors.primary,
    flexShrink: 1,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.four,
  },
  bodyWrapper: {
    width: '100%',
    maxWidth: ACCOUNT_MAX_WIDTH,
    gap: Spacing.three,
  },
  card: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.lg,
    padding: Spacing.four,
    alignItems: 'center',
    gap: Spacing.two + 4,
  },
  avatarBox: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  guestAvatarBox: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: colors.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.successBg,
    borderRadius: Radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  statusBadgeText: {
    fontSize: Typography.caption,
    fontWeight: '700',
    color: colors.successText,
  },
  cardTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: colors.primary,
    textAlign: 'center',
  },
  emailText: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.primary,
    textAlign: 'center',
  },
  description: {
    fontSize: Typography.body,
    color: colors.mutedText,
    textAlign: 'center',
    lineHeight: 20,
  },
  guestBanner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.lightGreen,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: Radii.sm,
    padding: 12,
  },
  guestBannerText: {
    flex: 1,
    fontSize: Typography.caption,
    color: colors.primary,
    lineHeight: 18,
  },
  errorBanner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: Radii.sm,
    padding: 12,
  },
  errorBannerText: {
    flex: 1,
    fontSize: Typography.caption,
    fontWeight: '600',
    color: colors.dangerText,
  },
  primaryButton: {
    width: '100%',
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.secondary,
    borderRadius: Radii.sm,
    marginTop: 4,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: Typography.body + 1,
    fontWeight: '700',
  },
  secondaryButton: {
    width: '100%',
    minHeight: TouchTarget.min + 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.lightGreen,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: Radii.sm,
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: Typography.body,
    fontWeight: '700',
  },
  logoutButton: {
    width: '100%',
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: Radii.sm,
    marginTop: 4,
  },
  logoutButtonText: {
    color: colors.dangerText,
    fontSize: Typography.body,
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  infoCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.lg,
    padding: 14,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  infoIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCopy: {
    flex: 1,
    minWidth: 0,
  },
  infoLabel: {
    fontSize: Typography.caption,
    color: colors.mutedText,
  },
  infoValue: {
    fontSize: Typography.body,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 1,
  },
  changeButton: {
    minHeight: 38,
    justifyContent: 'center',
    backgroundColor: colors.lightGreen,
    borderRadius: Radii.pill,
    paddingHorizontal: 13,
  },
  changeButtonText: {
    fontSize: Typography.caption,
    fontWeight: '700',
    color: colors.primary,
  },
  pressed: {
    opacity: 0.85,
  },
});
