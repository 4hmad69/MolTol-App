
import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    primary: '#142B4A',
    secondary: '#2876C7',
    lightBlue: '#EAF3FC',
    accent: '#F39A38',
    text: '#26364A',
    background: '#F7F9FC',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#EAF3FC',
    textSecondary: '#718096',
    white: '#FFFFFF',
    border: '#E8EDF4',
    pending: '#FFF1D6',
    pendingText: '#9A6500',
    approved: '#DDF5E7',
    approvedText: '#187443',
    rejected: '#FCE4E4',
    rejectedText: '#B42318',
  },
  dark: {
    primary: '#EAF3FC',
    secondary: '#65A8EA',
    lightBlue: '#243B55',
    accent: '#F39A38',
    text: '#F7F9FC',
    background: '#101B2A',
    backgroundElement: '#1B2A3D',
    backgroundSelected: '#243B55',
    textSecondary: '#AAB8C9',
    white: '#FFFFFF',
    border: '#34465B',
    pending: '#4A3820',
    pendingText: '#FFD58A',
    approved: '#1D4432',
    approvedText: '#8BE0AE',
    rejected: '#4A2929',
    rejectedText: '#FFAAAA',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;

export const MaxContentWidth = 800;
