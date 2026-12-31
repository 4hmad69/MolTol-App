import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  Colors,
  Radii,
  Shadows,
  Spacing,
  TouchTarget,
  Typography,
} from "@/constants/theme";

const colors = Colors.light;

export function LoadingState({ message = "Loading prices" }) {
  return (
    <View style={styles.loadingWrap} accessibilityLiveRegion="polite">
      <ActivityIndicator size="large" color={colors.secondary} />
      <Text style={styles.loadingText}>{message}</Text>
    </View>
  );
}

export function ErrorState({
  title = "Could not load prices. Check your internet",
  onRetry,
  retryLabel = "Try again",
}) {
  return (
    <View style={[styles.card, Shadows?.card]} accessibilityRole="alert">
      <View style={[styles.iconCircle, styles.errorIconCircle]}>
        <Ionicons
          name="cloud-offline-outline"
          size={26}
          color={colors.dangerText}
        />
      </View>
      <Text style={styles.errorTitle}>{title}</Text>
      {onRetry ? (
        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.pressed,
          ]}
          onPress={onRetry}
          accessibilityRole="button"
        >
          <Ionicons name="refresh-outline" size={17} color={colors.white} />
          <Text style={styles.primaryButtonText}>{retryLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function EmptyState({
  icon = "search-outline",
  title,
  description,
  actionLabel,
  onAction,
}) {
  return (
    <View style={[styles.card, Shadows?.card]}>
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={24} color={colors.secondary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {description ? (
        <Text style={styles.emptyDescription}>{description}</Text>
      ) : null}
      {actionLabel && onAction ? (
        <Pressable
          style={({ pressed }) => [
            styles.secondaryButton,
            pressed && styles.pressed,
          ]}
          onPress={onAction}
          accessibilityRole="button"
        >
          <Text style={styles.secondaryButtonText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    width: "100%",
    paddingVertical: Spacing.six,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.two + 4,
  },
  loadingText: {
    fontSize: Typography.body,
    fontWeight: "600",
    color: colors.mutedText,
  },
  card: {
    width: "100%",
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.lg,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.four + 4,
    alignItems: "center",
    gap: Spacing.two + 2,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.lightGreen,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.half,
  },
  errorIconCircle: {
    backgroundColor: colors.dangerBg,
  },
  errorTitle: {
    fontSize: Typography.body,
    fontWeight: "700",
    color: colors.dangerText,
    textAlign: "center",
    lineHeight: 20,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.primary,
    textAlign: "center",
  },
  emptyDescription: {
    fontSize: Typography.subtitle,
    color: colors.mutedText,
    textAlign: "center",
    lineHeight: 19,
  },
  primaryButton: {
    minHeight: TouchTarget.min,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.two - 1,
    backgroundColor: colors.secondary,
    borderRadius: Radii.sm,
    paddingVertical: 10,
    paddingHorizontal: Spacing.four - 2,
    marginTop: Spacing.one,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: Typography.body,
    fontWeight: "700",
  },
  secondaryButton: {
    minHeight: TouchTarget.min,
    justifyContent: "center",
    backgroundColor: colors.lightGreen,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: Radii.sm,
    paddingVertical: 10,
    paddingHorizontal: 20,
    marginTop: Spacing.one,
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: Typography.body,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.85,
  },
});
