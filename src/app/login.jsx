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

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { redirect, area, item } = useLocalSearchParams();
  const { signIn, isAuthenticated, isAnonymous, user } = useAuth();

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
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isSubmittingRef = useRef(false);
  const passwordInputRef = useRef(null);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(redirectTarget);
    }
  };

  const openSignup = () => {
    const params = {};
    if (redirectParam) params.redirect = redirectParam;
    if (areaParam) params.area = areaParam;
    if (itemParam) params.item = itemParam;
    router.replace({ pathname: '/signup', params });
  };

  const clearFieldError = (field) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleLogin = async () => {
    if (isSubmittingRef.current || submitting) {
      return;
    }

    isSubmittingRef.current = true;
    setSubmitting(true);
    setFormError(null);
    setFieldErrors({});

    try {
      const result = await signIn({ email, password });

      if (!result.ok) {
        if (result.field) {
          setFieldErrors({ [result.field]: result.errorMessage });
        } else {
          setFormError(result.errorMessage);
        }
        return;
      }

      router.replace(redirectTarget);
    } finally {
      isSubmittingRef.current = false;
      setSubmitting(false);
    }
  };

  const returnToReportNotice = redirectTarget.pathname === '/report-price';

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
              <Text style={styles.headerTitle}>Log in</Text>
              <Text style={styles.headerSubtitle}>
                Access your MolTol account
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
            <View style={[styles.card, Shadows?.card]}>
              <View style={styles.brandBlock}>
                <View style={styles.brandIconBox}>
                  <Ionicons
                    name="person-outline"
                    size={26}
                    color={colors.secondary}
                  />
                </View>
                <Text style={styles.logo}>
                  MolTol<Text style={styles.brandDot}>.</Text>
                </Text>
                <Text style={styles.cardTitle}>Welcome back</Text>
                <Text style={styles.cardSubtitle}>
                  {returnToReportNotice
                    ? 'Log in with your email account to submit a price report.'
                    : 'Sign in with your email and password to report local grocery prices.'}
                </Text>
              </View>

              {isAnonymous ? (
                <View style={styles.infoBanner}>
                  <Ionicons
                    name="information-circle-outline"
                    size={18}
                    color={colors.secondary}
                  />
                  <Text style={styles.infoBannerText}>
                    You are currently in a guest session. Log in with an email
                    account to submit reports.
                  </Text>
                </View>
              ) : null}

              {isAuthenticated && user?.email ? (
                <View style={styles.signedInBox}>
                  <Ionicons
                    name="checkmark-circle"
                    size={22}
                    color={colors.secondary}
                  />
                  <Text style={styles.signedInText}>
                    You are already logged in as {user.email}.
                  </Text>
                  <Pressable
                    style={({ pressed }) => [
                      styles.primaryButton,
                      pressed && styles.pressed,
                    ]}
                    onPress={() => router.replace(redirectTarget)}
                    accessibilityRole="button"
                  >
                    <Text style={styles.primaryButtonText}>Continue</Text>
                    <Ionicons
                      name="arrow-forward"
                      size={18}
                      color={colors.white}
                    />
                  </Pressable>
                </View>
              ) : (
                <>
                  {formError ? (
                    <View
                      style={styles.errorBanner}
                      accessibilityRole="alert"
                    >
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
                        placeholder="Enter your password"
                        placeholderTextColor={colors.mutedDecorative}
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoComplete="password"
                        textContentType="password"
                        returnKeyType="done"
                        editable={!submitting}
                        onSubmitEditing={handleLogin}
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

                  <Pressable
                    style={({ pressed }) => [
                      styles.primaryButton,
                      submitting && styles.buttonDisabled,
                      pressed && styles.pressed,
                    ]}
                    onPress={handleLogin}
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
                          Logging in...
                        </Text>
                      </>
                    ) : (
                      <>
                        <Ionicons
                          name="log-in-outline"
                          size={19}
                          color={colors.white}
                        />
                        <Text style={styles.primaryButtonText}>Log in</Text>
                      </>
                    )}
                  </Pressable>
                </>
              )}
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.switchText}>Don&apos;t have an account?</Text>
              <Pressable
                onPress={openSignup}
                disabled={submitting}
                style={({ pressed }) => [
                  styles.switchButton,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
              >
                <Text style={styles.switchButtonText}>Create account</Text>
              </Pressable>
            </View>

            <Text style={styles.publicNote}>
              Browsing grocery prices and comparing shops is always open without
              logging in.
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
  signedInBox: {
    alignItems: 'center',
    gap: Spacing.two + 4,
    paddingTop: Spacing.two,
  },
  signedInText: {
    fontSize: Typography.body,
    color: colors.primary,
    textAlign: 'center',
    lineHeight: 20,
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
