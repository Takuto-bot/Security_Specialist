import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { InfraJourney } from '../../../components/InfraJourney';
import { Crumbs, TopBar } from '../../../components/ui';
import { useFigureWidth } from '../../../lib/layout';
import { useReducedMotion } from '../../../lib/motion';
import { C, T } from '../../../theme';

// Infra 第1段（全体）：動く旅
export default function InfraTop() {
  const inset = useSafeAreaInsets();
  const w = useFigureWidth();
  const still = useReducedMotion();
  return (
    <View style={[s.screen, { paddingTop: inset.top }]}>
      <TopBar />
      <ScrollView contentContainerStyle={s.body}>
        <View style={s.wrap}>
          <Crumbs items={[{ label: 'Infra' }]} />
          <Text style={[s.title]}>Network & Systems</Text>
          <Text style={[T.sub, { color: C.sub }]}>層をタップすると、その層の中へ進む</Text>
          <View style={{ height: 12 }} />
          <InfraJourney width={w} still={still} current="application" onOpen={(id) => router.push(`/infra/${id}`)} />
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  body: { paddingBottom: 32, alignItems: 'center' },
  wrap: { paddingHorizontal: 20, gap: 4, maxWidth: 430, width: '100%' },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '700', color: C.ink },
});
