import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';

import { Colors } from '@/constants/theme';
import { useAnonymousAuth } from '@/hooks/use-anonymous-auth';

const MolTolLightTheme = {
  ...DefaultTheme,
  dark: false,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.light.secondary,
    background: Colors.light.background,
    card: Colors.light.white,
    text: Colors.light.text,
    border: Colors.light.border,
    notification: Colors.light.secondary,
  },
};

export default function RootLayout() {
  useAnonymousAuth();

  return (
    <ThemeProvider value={MolTolLightTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="choose-area" />
        <Stack.Screen name="item-prices" />
        <Stack.Screen name="report-price" />
      </Stack>
    </ThemeProvider>
  );
}
