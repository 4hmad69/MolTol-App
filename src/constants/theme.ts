import "@/global.css";

import { Platform } from "react-native";

export const Colors = {
  light: {
    primary: "#173F2B",
    secondary: "#2F6845",
    lightGreen: "#EAF0E5",
    lightBlue: "#EAF0E5",
    mutedGreen: "#A8BE91",
    accent: "#A8BE91",
    text: "#292D29",
    background: "#F8F5ED",
    backgroundElement: "#FFFFFF",
    backgroundSelected: "#EAF0E5",
    muted: "#555D53",
    mutedText: "#555D53",
    textSecondary: "#555D53",
    mutedDecorative: "#737A70",
    white: "#FFFFFF",
    border: "#E7E1D5",
    successBg: "#E6F0E5",
    successText: "#285B39",
    warningBg: "#FFF2D9",
    warningText: "#956300",
    dangerBg: "#FCE9E6",
    dangerText: "#A33D32",
    dangerBorder: "#E5B4AE",
    pending: "#FFF2D9",
    pendingText: "#956300",
    approved: "#E6F0E5",
    approvedText: "#285B39",
    rejected: "#FCE9E6",
    rejectedText: "#A33D32",
  },
  dark: {
    primary: "#EAF0E5",
    secondary: "#A8BE91",
    lightGreen: "#263D30",
    lightBlue: "#263D30",
    mutedGreen: "#A8BE91",
    accent: "#A8BE91",
    text: "#F5F4EC",
    background: "#17231B",
    backgroundElement: "#223128",
    backgroundSelected: "#2C4234",
    muted: "#B2B8AA",
    mutedText: "#B2B8AA",
    textSecondary: "#B2B8AA",
    mutedDecorative: "#B2B8AA",
    white: "#FFFFFF",
    border: "#3A4A3D",
    successBg: "#263D30",
    successText: "#B9D7AE",
    warningBg: "#493C24",
    warningText: "#F4D58C",
    dangerBg: "#482C29",
    dangerText: "#F2B0A5",
    dangerBorder: "#7B453F",
    pending: "#493C24",
    pendingText: "#F4D58C",
    approved: "#263D30",
    approvedText: "#B9D7AE",
    rejected: "#482C29",
    rejectedText: "#F2B0A5",
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: "system-ui",
    serif: "ui-serif",
    rounded: "ui-rounded",
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "var(--font-display)",
    serif: "var(--font-serif)",
    rounded: "var(--font-rounded)",
    mono: "var(--font-mono)",
  },
});

export const Typography = {
  caption: 12,
  body: 14,
  subtitle: 13,
  title: 18,
  price: 17,
  heroPrice: 32,
  tabularNums: {
    fontVariant: ["tabular-nums"] as ("tabular-nums")[],
  },
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const TouchTarget = {
  min: 44,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;

export const MaxContentWidth = 800;

export const Radii = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
} as const;

export const Shadows = Platform.select({
  ios: {
    card: {
      shadowColor: "#173F2B",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
    },
    elevated: {
      shadowColor: "#173F2B",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
    },
  },
  android: {
    card: { elevation: 2 },
    elevated: { elevation: 4 },
  },
  default: {
    card: {
      boxShadow: "0px 2px 8px rgba(23, 63, 43, 0.06)",
    },
    elevated: {
      boxShadow: "0px 4px 12px rgba(23, 63, 43, 0.10)",
    },
  },
});
