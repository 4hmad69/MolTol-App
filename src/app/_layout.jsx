import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';

import { Colors } from '@/constants/theme';
import { AuthProvider } from '@/contexts/AuthContext';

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
  return (
    <ThemeProvider value={MolTolLightTheme}>
      <AuthProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="choose-area" />
          <Stack.Screen name="item-prices" />
          <Stack.Screen name="report-price" />
          <Stack.Screen name="login" />
          <Stack.Screen name="signup" />
        </Stack>
      </AuthProvider>
    </ThemeProvider>
  );
}
