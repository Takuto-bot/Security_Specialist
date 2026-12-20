import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { DarkTheme, ThemeProvider } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '../components/TabBar';
import { ToastProvider } from '../components/Toast';
import { C } from '../theme';

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: C.tabBar, primary: C.acc, border: C.line, text: C.ink } };

// 下のタブは5つ：ホーム / Infra / Crypto / Attack / GRC
export default function RootLayout() {
  return (
    <ThemeProvider value={theme}>
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <ToastProvider>
          <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.bg } }}>
            <Tabs.Screen name="index" />
            <Tabs.Screen name="infra" />
            <Tabs.Screen name="crypto" />
            <Tabs.Screen name="attack" />
            <Tabs.Screen name="grc" />
          </Tabs>
        </ToastProvider>
        <StatusBar style="light" />
      </View>
    </ThemeProvider>
  );
}
