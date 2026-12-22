import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { ToastProvider } from '../components/Toast';
import { APP_NAME } from '../components/Wordmark';
import { C } from '../theme';

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: C.tabBar, primary: C.acc, border: C.line, text: C.ink } };

// ホームと問題だけ
export default function RootLayout() {
  return (
    <ThemeProvider value={theme}>
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <ToastProvider>
          <Stack screenOptions={{ headerShown: false, title: APP_NAME, contentStyle: { backgroundColor: C.bg } }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="quiz" options={{ animation: 'fade' }} />
          </Stack>
        </ToastProvider>
        <StatusBar style="light" />
      </View>
    </ThemeProvider>
  );
}
