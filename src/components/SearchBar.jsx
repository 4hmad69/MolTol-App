import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import { Colors, Radii } from "@/constants/theme";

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
        color={focused ? colors.secondary : colors.muted}
      />
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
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
          hitSlop={8}
          style={styles.clearButton}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
        >
          <Ionicons name="close-circle" size={18} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: 13,
  },
  containerFocused: {
    borderColor: colors.secondary,
  },
  containerDisabled: {
    opacity: 0.6,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    paddingVertical: 10,
  },
  clearButton: {
    alignItems: "center",
    justifyContent: "center",
  },
});
