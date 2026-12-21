// タブバー：高さ84。選んでいるタブだけシアン、ほかはグレー。分野の色は使わない
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { C, TAB_BAR_H, T } from '../theme';
import { AttackIcon, CryptoIcon, GrcIcon, HomeIcon, InfraIcon } from './Icons';

const TABS: Record<string, { label: string; Icon: typeof HomeIcon }> = {
  visual: { label: 'ホーム', Icon: HomeIcon },
  infra: { label: 'Infra', Icon: InfraIcon },
  crypto: { label: 'Crypto', Icon: CryptoIcon },
  attack: { label: 'Attack', Icon: AttackIcon },
  grc: { label: 'GRC', Icon: GrcIcon },
};

export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const inset = useSafeAreaInsets();
  return (
    <View style={[s.bar, { height: Math.max(TAB_BAR_H, 50 + inset.bottom) }]} accessibilityRole="tablist">
      {state.routes.map((route, i) => {
        const t = TABS[route.name];
        if (!t) return null;
        const on = state.index === i;
        const color = on ? C.acc : C.dim;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t.label}
            style={s.tab}
            onPress={() => navigateToTab(route.key)}
          >
            <t.Icon color={color} />
            <Text style={[s.label, { color, fontWeight: on ? '700' : '500' }]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: C.tabBar, borderTopWidth: 1, borderTopColor: C.line },
  tab: { flex: 1, alignItems: 'center', gap: 4, paddingTop: 10 },
  label: { ...T.tab },
});
