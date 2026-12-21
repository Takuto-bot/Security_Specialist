import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LayerMark } from '../../../components/LayerMark';
import { LayerPathMap } from '../../../components/LayerPathMap';
import { Placeholder } from '../../../components/Placeholder';
import { Crumbs, Formal, KindTag, OutlineTag, PrimaryButton, Sheet, TopBar } from '../../../components/ui';
import { ELEMENTS, LAYER_DATA, labelOf, secondTab } from '../../../data/infra';
import { layerById } from '../../../data/layers';
import type { Outside } from '../../../data/types';
import { useFigureWidth } from '../../../lib/layout';
import { useReducedMotion } from '../../../lib/motion';
import { C, T } from '../../../theme';

const back = () => (router.canGoBack() ? router.back() : router.replace('/infra'));

// 第2段（層の関係マップ：荷物が通る道）と第3段（要素を押す）
export default function LayerScreen() {
  const { layer } = useLocalSearchParams<{ layer: string }>();
  const L = layerById(layer);
  const inset = useSafeAreaInsets();
  const w = useFigureWidth();
  const still = useReducedMotion();
  const [sel, setSel] = useState<string | null>(null);

  if (!L) return <Placeholder crumbs={[{ label: 'Infra', onPress: back }, { label: '？' }]} title="見つからない" note="この層はない。" onBack={back} />;
  const data = LAYER_DATA[L.id];
  if (!L.ready || !data)
    return (
      <Placeholder
        crumbs={[{ label: 'Infra', onPress: back }, { label: L.short }]}
        title={L.name}
        lead={L.role}
        note="この層の画面は、まだアプリに入れていない。道の型は決まっていて、道に乗せる要素は画面の流れを決めるチャットで決める（企画書 8章）。"
        onBack={back}
      />
    );

  return (
    <View style={[s.screen, { paddingTop: inset.top }]}>
      <TopBar onBack={() => (sel ? setSel(null) : back())} />
      <ScrollView contentContainerStyle={s.body}>
        <View style={s.wrap}>
          <Crumbs items={[{ label: 'Infra', onPress: back }, { label: L.name }]} />
          <Text style={s.h1}>{L.name}</Text>
          <Text style={[T.sub, { color: C.sub }]}>{L.role}</Text>
          <View style={s.row}>
            <Text style={s.hint}>{sel ? `${data.outside[sel]?.label ?? labelOf(sel)}の関係だけ光っている` : '荷物の通り道。要素を押すと、その関係だけ光る'}</Text>
            <LayerMark no={L.no} onPress={back} />
          </View>
          <LayerPathMap data={data} width={w} sel={sel} still={still} onPress={setSel} />
        </View>
        {sel && <View style={{ height: 300 }} />}
      </ScrollView>
      {sel && <ElementSheet id={sel} outside={data.outside} onClose={() => setSel(null)} />}
    </View>
  );
}

function ElementSheet({ id, outside, onClose }: { id: string; outside: Record<string, Outside>; onClose: () => void }) {
  const o = outside[id];
  if (o)
    return (
      <Sheet title={o.label} tag={<OutlineTag label={o.where} />} onClose={onClose}>
        <Text style={[T.body, { color: C.ink }]}>{o.say}</Text>
        <Text style={[T.caption, { color: C.sub, fontWeight: '400' }]}>この層の要素ではないので、つながりとしてだけ出す。</Text>
      </Sheet>
    );
  const e = ELEMENTS[id];
  const [a, v, b] = e.rel;
  const box = (x: string) => (x === e.label ? s.relMe : s.relOther);
  return (
    <Sheet title={e.label} tag={<KindTag kind={e.kind} />} onClose={onClose}>
      {e.formal && <View style={{ marginTop: -6 }}><Formal v={e.formal} /></View>}
      <Text style={[T.body, { color: C.ink }]}>{e.say}</Text>
      <View style={s.rel}>
        <View style={box(a)}><Text style={s.relText}>{a}</Text></View>
        <Text style={s.relVerb}>→ {v} →</Text>
        <View style={box(b)}><Text style={s.relText}>{b}</Text></View>
      </View>
      <PrimaryButton label="開く" sub={`関係・${secondTab(e)}`} onPress={() => { onClose(); router.push(`/infra/element/${id}`); }} />
    </Sheet>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  body: { paddingBottom: 32, alignItems: 'center' },
  wrap: { paddingHorizontal: 20, gap: 4, maxWidth: 430, width: '100%' },
  h1: { fontSize: 22, lineHeight: 28, fontWeight: '700', color: C.ink },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 6 },
  hint: { fontSize: 12, lineHeight: 16, color: C.sub, flexShrink: 1 },
  rel: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  relMe: { paddingVertical: 4, paddingHorizontal: 10, borderWidth: 1, borderColor: C.ink, borderRadius: 8 },
  relOther: { paddingVertical: 4, paddingHorizontal: 10, borderWidth: 1, borderColor: C.dim, borderStyle: 'dashed', borderRadius: 8 },
  relText: { fontSize: 13, color: C.ink, fontWeight: '600' },
  relVerb: { fontSize: 13, color: C.acc },
});
