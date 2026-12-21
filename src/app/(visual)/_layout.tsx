import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '../../components/TabBar';
import { C } from '../../theme';

// ビジュアライズ：下のタブは5つ（ホーム / Infra / Crypto / Attack / GRC）
export default function VisualLayout() {
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.bg } }}>
      <Tabs.Screen name="visual" />
      <Tabs.Screen name="infra" />
      <Tabs.Screen name="crypto" />
      <Tabs.Screen name="attack" />
      <Tabs.Screen name="grc" />
    </Tabs>
  );
}
