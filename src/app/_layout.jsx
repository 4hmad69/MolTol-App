
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';

import { useAnonymousAuth } from '@/hooks/use-anonymous-auth';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  useAnonymousAuth();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="choose-area" />
        <Stack.Screen name="item-prices" />
        <Stack.Screen name="report-price" />
      </Stack>
    </ThemeProvider>
  );
}
