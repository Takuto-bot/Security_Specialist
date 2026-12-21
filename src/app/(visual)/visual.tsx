import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NextIcon } from '../../components/Icons';
import { Crumbs, TopBar } from '../../components/ui';
import { C, T } from '../../theme';

// ビジュアライズのホーム：続きから、4分野の入口（進み具合と記録は学習機能が決まってから）
const toTop = () => (router.canGoBack() ? router.back() : router.replace('/'));
const FIELDS = [
  { tab: 'Infra', name: 'Network & Systems', color: '#5B8DEF', href: '/infra' as const },
  { tab: 'Crypto', name: 'Crypto & Identity', color: '#9B7BEA', href: '/crypto' as const },
  { tab: 'Attack', name: 'Attack & Defense', color: '#EF5B5B', href: '/attack' as const },
  { tab: 'GRC', name: 'Governance & Compliance', color: '#E8A33D', href: '/grc' as const },
];

export default function VisualHome() {
  const inset = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: inset.top }}>
      <TopBar onBack={toTop} />
      <ScrollView contentContainerStyle={s.body}>
        <Crumbs items={[{ label: 'ホーム', onPress: toTop }, { label: 'ビジュアライズ' }]} />
        <Text style={[T.titleL, { color: C.ink }]}>つながりで覚える</Text>
        <Text style={s.sec}>続きから</Text>
        <Pressable onPress={() => router.navigate('/infra/application')} style={({ pressed }) => [s.row, { borderColor: C.acc, borderWidth: 2 }, pressed && { backgroundColor: C.lift }]} accessibilityRole="button">
          <View style={{ flex: 1 }}>
            <Text style={[T.headline, { color: C.ink }]}>アプリケーション層</Text>
            <Text style={[T.sub, { color: C.sub }]}>Infra › 何をやりとりするか</Text>
          </View>
          <NextIcon color={C.dim} size={18} />
        </Pressable>
        <Text style={s.sec}>分野</Text>
        {FIELDS.map((f) => (
          <Pressable key={f.tab} onPress={() => router.navigate(f.href)} style={({ pressed }) => [s.row, pressed && { backgroundColor: C.lift }]} accessibilityRole="button">
            <View style={[s.dot, { backgroundColor: f.color }]} />
            <View style={{ flex: 1 }}>
              <Text style={[T.headline, { color: C.ink }]}>{f.tab}</Text>
              <Text style={[T.sub, { color: C.sub }]}>{f.name}</Text>
            </View>
            <NextIcon color={C.dim} size={18} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  body: { paddingHorizontal: 20, paddingBottom: 32, gap: 8, maxWidth: 430, width: '100%', alignSelf: 'center' },
  sec: { ...T.sub, color: C.sub, marginTop: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: C.face, borderWidth: 1, borderColor: C.line, borderRadius: 12 },
  dot: { width: 8, height: 8, borderRadius: 99 },
});
