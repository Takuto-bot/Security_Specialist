import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { ToastProvider } from '../components/Toast';
import { C } from '../theme';

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: C.tabBar, primary: C.acc, border: C.line, text: C.ink } };

// いちばん上はホーム（ビジュアライズ・問題を選ぶ）。ビジュアライズの中に下のタブ5つがある
export default function RootLayout() {
  return (
    <ThemeProvider value={theme}>
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <ToastProvider>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(visual)" />
            <Stack.Screen name="quiz" options={{ animation: 'fade' }} />
          </Stack>
        </ToastProvider>
        <StatusBar style="light" />
      </View>
    </ThemeProvider>
  );
}
