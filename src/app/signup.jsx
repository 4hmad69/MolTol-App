import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import {
  Colors,
  MaxContentWidth,
  Radii,
  Shadows,
  Spacing,
  TouchTarget,
  Typography,
} from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { getSingleParam } from '@/data';
import { getSafeAuthRedirect } from '@/lib/auth';

const colors = Colors.light;
const AUTH_MAX_WIDTH = Math.min(MaxContentWidth, 500);

export default function SignupScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { redirect, area, item } = useLocalSearchParams();
  const { signUp } = useAuth();

  const redirectParam = getSingleParam(redirect);
  const areaParam = getSingleParam(area);
  const itemParam = getSingleParam(item);

  const redirectTarget = useMemo(
    () =>
      getSafeAuthRedirect({
        redirect: redirectParam,
        area: areaParam,
        item: itemParam,
      }),
    [redirectParam, areaParam, itemParam]
  );

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmationState, setConfirmationState] = useState(null);

  const isSubmittingRef = useRef(false);
  const passwordInputRef = useRef(null);
  const confirmInputRef = useRef(null);

  const buildAuthParams = () => {
    const params = {};
    if (redirectParam) params.redirect = redirectParam;
    if (areaParam) params.area = areaParam;
    if (itemParam) params.item = itemParam;
    return params;
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(redirectTarget);
    }
  };

  const openLogin = () => {
    router.replace({ pathname: '/login', params: buildAuthParams() });
  };

  const clearFieldError = (field) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSignup = async () => {
    if (isSubmittingRef.current || submitting) {
      return;
    }

    isSubmittingRef.current = true;
    setSubmitting(true);
    setFormError(null);
    setFieldErrors({});

    try {
      const result = await signUp({ email, password, confirmPassword });

      if (!result.ok) {
        if (result.field) {
          setFieldErrors({ [result.field]: result.errorMessage });
        } else {
          setFormError(result.errorMessage);
        }
        return;
      }

      if (result.needsEmailConfirmation) {
        setConfirmationState({
          email: email.trim().toLowerCase(),
          alreadyRegistered: Boolean(result.alreadyRegistered),
        });
        return;
      }

      router.replace(redirectTarget);
    } finally {
      isSubmittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.headerOuter}>
          <View style={styles.headerInner}>
            <Pressable
              style={({ pressed }) => [
                styles.backButton,
                pressed && styles.pressed,
              ]}
              onPress={handleBack}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="arrow-back" size={21} color={colors.primary} />
            </Pressable>

            <View style={styles.headerCopy}>
              <Text style={styles.headerTitle}>Create Account</Text>
              <Text style={styles.headerSubtitle}>
                Join MolTol to report local prices
              </Text>
            </View>

            <View style={styles.headerSpacer} />
          </View>
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom + 24, Spacing.five) },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.bodyWrapper}>
            {confirmationState ? (
              <View style={[styles.card, Shadows?.card]}>
                <View style={styles.brandBlock}>
                  <View style={styles.confirmIconBox}>
                    <Ionicons
                      name="mail-unread-outline"
                      size={28}
                      color={colors.secondary}
                    />
                  </View>
                  <Text style={styles.cardTitle}>Confirm your email</Text>
                  <Text style={styles.confirmBody}>
                    {confirmationState.alreadyRegistered
                      ? `If ${confirmationState.email} is not confirmed yet, please check your inbox and spam folder. If you already have a confirmed account, you can log in now.`
                      : `We sent a confirmation link to ${confirmationState.email}. Please check your inbox and spam folder to verify your account before logging in.`}
                  </Text>
                </View>

                <View style={styles.infoBanner}>
                  <Ionicons
                    name="information-circle-outline"
                    size={18}
                    color={colors.secondary}
                  />
                  <Text style={styles.infoBannerText}>
                    You are not logged in yet. After confirming your email,
                    return here and log in to report prices.
                  </Text>
                </View>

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
                  <Text style={styles.primaryButtonText}>Go to Log in</Text>
                </Pressable>

                <Pressable
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => router.replace('/')}
                  accessibilityRole="button"
                >
                  <Text style={styles.secondaryButtonText}>
                    Continue browsing prices
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={[styles.card, Shadows?.card]}>
                <View style={styles.brandBlock}>
                  <View style={styles.brandIconBox}>
                    <Ionicons
                      name="person-add-outline"
                      size={26}
                      color={colors.secondary}
                    />
                  </View>
                  <Text style={styles.logo}>
                    MolTol<Text style={styles.brandDot}>.</Text>
                  </Text>
                  <Text style={styles.cardTitle}>Create your account</Text>
                  <Text style={styles.cardSubtitle}>
                    Use your email address to submit grocery price reports for
                    your neighbourhood.
                  </Text>
                </View>

                {formError ? (
                  <View style={styles.errorBanner} accessibilityRole="alert">
                    <Ionicons
                      name="alert-circle-outline"
                      size={19}
                      color={colors.dangerText}
                    />
                    <Text style={styles.errorBannerText}>{formError}</Text>
                  </View>
                ) : null}

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Email address</Text>
                  <View
                    style={[
                      styles.inputWrap,
                      focusedField === 'email' && styles.inputWrapFocused,
                      fieldErrors.email && styles.inputWrapError,
                    ]}
                  >
                    <Ionicons
                      name="mail-outline"
                      size={19}
                      color={colors.mutedText}
                    />
                    <TextInput
                      style={styles.input}
                      value={email}
                      onChangeText={(value) => {
                        setEmail(value);
                        clearFieldError('email');
                        if (formError) setFormError(null);
                      }}
                      onFocus={() => setFocusedField('email')}
                      onBlur={() => setFocusedField(null)}
                      placeholder="you@example.com"
                      placeholderTextColor={colors.mutedDecorative}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="email"
                      textContentType="emailAddress"
                      returnKeyType="next"
                      editable={!submitting}
                      onSubmitEditing={() => passwordInputRef.current?.focus()}
                      accessibilityLabel="Email address"
                    />
                  </View>
                  {fieldErrors.email ? (
                    <Text
                      style={styles.fieldErrorText}
                      accessibilityRole="alert"
                    >
                      {fieldErrors.email}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Password</Text>
                  <View
                    style={[
                      styles.inputWrap,
                      focusedField === 'password' && styles.inputWrapFocused,
                      fieldErrors.password && styles.inputWrapError,
                    ]}
                  >
                    <Ionicons
                      name="lock-closed-outline"
                      size={19}
                      color={colors.mutedText}
                    />
                    <TextInput
                      ref={passwordInputRef}
                      style={styles.input}
                      value={password}
                      onChangeText={(value) => {
                        setPassword(value);
                        clearFieldError('password');
                        if (formError) setFormError(null);
                      }}
                      onFocus={() => setFocusedField('password')}
                      onBlur={() => setFocusedField(null)}
                      placeholder="At least 6 characters"
                      placeholderTextColor={colors.mutedDecorative}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="new-password"
                      textContentType="newPassword"
                      returnKeyType="next"
                      editable={!submitting}
                      onSubmitEditing={() => confirmInputRef.current?.focus()}
                      accessibilityLabel="Password"
                    />
                    <Pressable
                      onPress={() => setShowPassword((prev) => !prev)}
                      style={styles.eyeButton}
                      accessibilityRole="button"
                      accessibilityLabel={
                        showPassword ? 'Hide password' : 'Show password'
                      }
                    >
                      <Ionicons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color={colors.mutedText}
                      />
                    </Pressable>
                  </View>
                  {fieldErrors.password ? (
                    <Text
                      style={styles.fieldErrorText}
                      accessibilityRole="alert"
                    >
                      {fieldErrors.password}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Confirm password</Text>
                  <View
                    style={[
                      styles.inputWrap,
                      focusedField === 'confirmPassword' &&
                        styles.inputWrapFocused,
                      fieldErrors.confirmPassword && styles.inputWrapError,
                    ]}
                  >
                    <Ionicons
                      name="shield-checkmark-outline"
                      size={19}
                      color={colors.mutedText}
                    />
                    <TextInput
                      ref={confirmInputRef}
                      style={styles.input}
                      value={confirmPassword}
                      onChangeText={(value) => {
                        setConfirmPassword(value);
                        clearFieldError('confirmPassword');
                        if (formError) setFormError(null);
                      }}
                      onFocus={() => setFocusedField('confirmPassword')}
                      onBlur={() => setFocusedField(null)}
                      placeholder="Re-enter your password"
                      placeholderTextColor={colors.mutedDecorative}
                      secureTextEntry={!showConfirmPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="new-password"
                      textContentType="newPassword"
                      returnKeyType="done"
                      editable={!submitting}
                      onSubmitEditing={handleSignup}
                      accessibilityLabel="Confirm password"
                    />
                    <Pressable
                      onPress={() => setShowConfirmPassword((prev) => !prev)}
                      style={styles.eyeButton}
                      accessibilityRole="button"
                      accessibilityLabel={
                        showConfirmPassword
                          ? 'Hide confirm password'
                          : 'Show confirm password'
                      }
                    >
                      <Ionicons
                        name={
                          showConfirmPassword ? 'eye-off-outline' : 'eye-outline'
                        }
                        size={20}
                        color={colors.mutedText}
                      />
                    </Pressable>
                  </View>
                  {fieldErrors.confirmPassword ? (
                    <Text
                      style={styles.fieldErrorText}
                      accessibilityRole="alert"
                    >
                      {fieldErrors.confirmPassword}
                    </Text>
                  ) : null}
                </View>

                <Pressable
                  style={({ pressed }) => [
                    styles.primaryButton,
                    submitting && styles.buttonDisabled,
                    pressed && styles.pressed,
                  ]}
                  onPress={handleSignup}
                  disabled={submitting}
                  accessibilityRole="button"
                  accessibilityState={{
                    disabled: submitting,
                    busy: submitting,
                  }}
                >
                  {submitting ? (
                    <>
                      <ActivityIndicator size="small" color={colors.white} />
                      <Text style={styles.primaryButtonText}>
                        Creating account...
                      </Text>
                    </>
                  ) : (
                    <>
                      <Ionicons
                        name="person-add-outline"
                        size={19}
                        color={colors.white}
                      />
                      <Text style={styles.primaryButtonText}>Sign up</Text>
                    </>
                  )}
                </Pressable>
              </View>
            )}

            {!confirmationState ? (
              <View style={styles.switchRow}>
                <Text style={styles.switchText}>Already have an account?</Text>
                <Pressable
                  onPress={openLogin}
                  disabled={submitting}
                  style={({ pressed }) => [
                    styles.switchButton,
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="button"
                >
                  <Text style={styles.switchButtonText}>Log in</Text>
                </Pressable>
              </View>
            ) : null}

            <Text style={styles.publicNote}>
              Browsing grocery prices and comparing shops is always open without
              creating an account.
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
    paddingVertical: Spacing.two + 4,
  },
  backButton: {
    width: TouchTarget.min,
    height: TouchTarget.min,
    borderRadius: Radii.sm + 2,
    backgroundColor: colors.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: {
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
    marginTop: 1,
  },
  headerSpacer: {
    width: TouchTarget.min,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.four,
  },
  bodyWrapper: {
    width: '100%',
    maxWidth: AUTH_MAX_WIDTH,
    gap: Spacing.three,
  },
  card: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.lg,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  brandBlock: {
    alignItems: 'center',
    gap: 6,
  },
  brandIconBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  confirmIconBox: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: colors.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  logo: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: -0.6,
  },
  brandDot: {
    color: colors.accent,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primary,
    textAlign: 'center',
    marginTop: 2,
  },
  cardSubtitle: {
    fontSize: Typography.subtitle,
    color: colors.mutedText,
    textAlign: 'center',
    lineHeight: 19,
  },
  confirmBody: {
    fontSize: Typography.body,
    color: colors.text,
    textAlign: 'center',
    lineHeight: 21,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.lightGreen,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: Radii.sm,
    padding: 12,
  },
  infoBannerText: {
    flex: 1,
    fontSize: Typography.caption,
    color: colors.primary,
    lineHeight: 18,
  },
  errorBanner: {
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
    fontSize: Typography.subtitle,
    fontWeight: '600',
    color: colors.dangerText,
    lineHeight: 18,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: Typography.subtitle,
    fontWeight: '700',
    color: colors.primary,
  },
  inputWrap: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.sm,
    paddingLeft: 13,
    paddingRight: 6,
  },
  inputWrapFocused: {
    borderColor: colors.secondary,
    backgroundColor: colors.white,
  },
  inputWrapError: {
    borderColor: colors.dangerBorder,
    backgroundColor: colors.dangerBg,
  },
  input: {
    flex: 1,
    minHeight: 48,
    fontSize: Typography.body,
    color: colors.text,
    paddingVertical: 10,
  },
  eyeButton: {
    width: TouchTarget.min,
    height: TouchTarget.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldErrorText: {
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
    paddingVertical: 12,
    paddingHorizontal: Spacing.three,
    marginTop: 4,
  },
  primaryButtonText: {
    fontSize: Typography.body + 1,
    fontWeight: '700',
    color: colors.white,
  },
  secondaryButton: {
    width: '100%',
    minHeight: TouchTarget.min,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lightGreen,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: Radii.sm,
    paddingVertical: 10,
    paddingHorizontal: Spacing.three,
  },
  secondaryButtonText: {
    fontSize: Typography.body,
    fontWeight: '700',
    color: colors.primary,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  switchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  switchText: {
    fontSize: Typography.body,
    color: colors.mutedText,
  },
  switchButton: {
    minHeight: TouchTarget.min,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  switchButtonText: {
    fontSize: Typography.body,
    fontWeight: '700',
    color: colors.secondary,
  },
  publicNote: {
    fontSize: Typography.caption,
    color: colors.mutedText,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: Spacing.two,
  },
  pressed: {
    opacity: 0.85,
  },
});
