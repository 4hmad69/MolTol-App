import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, TextInput, View } from "react-native";

import { Colors, Radii, TouchTarget, Typography } from "@/constants/theme";

const colors = Colors.light;

export default function SearchBar({
  value,
  onChangeText,
  placeholder = "Search...",
  editable = true,
  accessibilityLabel,
  style,
}) {
  const [focused, setFocused] = useState(false);
  const hasValue = String(value ?? "").length > 0;

  return (
    <View
      style={[
        styles.container,
        focused && styles.containerFocused,
        !editable && styles.containerDisabled,
        style,
      ]}
    >
      <Ionicons
        name="search-outline"
        size={19}
        color={focused ? colors.secondary : colors.mutedText}
      />
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedText}
        editable={editable}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel={accessibilityLabel || placeholder}
      />
      {hasValue && editable ? (
        <Pressable
          onPress={() => onChangeText("")}
          style={({ pressed }) => [
            styles.clearButton,
            pressed && styles.clearButtonPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
        >
          <Ionicons name="close-circle" size={20} color={colors.mutedText} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: TouchTarget.min + 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.md,
    paddingLeft: 13,
    paddingRight: 4,
  },
  containerFocused: {
    borderColor: colors.secondary,
    borderWidth: 1.5,
  },
  containerDisabled: {
    opacity: 0.6,
  },
  input: {
    flex: 1,
    minHeight: TouchTarget.min,
    fontSize: Typography.body,
    color: colors.text,
    paddingVertical: 10,
    paddingRight: 6,
    ...Platform.select({
      web: {
        outlineStyle: "none",
      },
      default: {},
    }),
  },
  clearButton: {
    width: TouchTarget.min,
    height: TouchTarget.min,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radii.pill,
  },
  clearButtonPressed: {
    backgroundColor: colors.lightGreen,
  },
});
