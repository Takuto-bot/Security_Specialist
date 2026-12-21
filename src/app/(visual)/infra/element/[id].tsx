import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MotionPlayer } from '../../../../components/MotionPlayer';
import { Placeholder } from '../../../../components/Placeholder';
import { RelationMap, linkLabel } from '../../../../components/RelationMap';
import { useToast } from '../../../../components/Toast';
import { CompareTable, Crumbs, Formal, Mono, OutlineTag, PrimaryButton, SecondaryButton, Sheet, TopBar } from '../../../../components/ui';
import { ELEMENTS, ELEMENT_LAYER, labelOf, secondTab } from '../../../../data/infra';
import { layerById } from '../../../../data/layers';
import type { Element, Link, Structure } from '../../../../data/types';
import { useFigureWidth } from '../../../../lib/layout';
import { useReducedMotion } from '../../../../lib/motion';
import { C, KIND, MONO, T } from '../../../../theme';


// 第4段：要素を開く。見出し（名前・正式名称・一言説明）の下に「関係・動き」の切り替え
export default function ElementScreen() {
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  const e = ELEMENTS[id];
  const L = e ? layerById(ELEMENT_LAYER[e.id]) : undefined;
  const layerHref = `/infra/${L?.id ?? ''}` as const;
  const back = () => (router.canGoBack() ? router.back() : router.replace(L ? layerHref : '/infra'));
  const inset = useSafeAreaInsets();
  const w = useFigureWidth();
  const still = useReducedMotion();
  const toast = useToast();
  const [tab, setTab] = useState<'rel' | 'mech'>('rel');
  const [pick, setPick] = useState<Link | null>(null);

  if (!e) return <Placeholder crumbs={[{ label: 'Infra' }, { label: '？' }]} title="見つからない" note="この要素はない。" onBack={back} />;

  const go = (to: string) => {
    setPick(null);
    router.push({ pathname: '/infra/element/[id]', params: { id: to, from: e.id } });
  };
  /** 別の層・別の分野へ。移り先の要素があれば中心を入れ替え、なければ一言だけ出す */
  const ext = (where: string, to?: string) => (to && ELEMENTS[to] ? go(to) : toast(`${where}の画面はまだない`));
  const onPick = (i: number) => {
    const l = e.links[i];
    if (l.type === 'move') go(l.to);
    else setPick(l);
  };

  return (
    <View style={[s.screen, { paddingTop: inset.top }]}>
      <TopBar onBack={() => (pick ? setPick(null) : back())} />
      <ScrollView contentContainerStyle={s.body}>
        <View style={s.wrap}>
          {from && ELEMENTS[from] && (
            <Pressable onPress={back} hitSlop={8} accessibilityRole="button"><Text style={s.backTo}>‹ {labelOf(from)}に戻る</Text></Pressable>
          )}
          <Crumbs items={[{ label: 'Infra', onPress: () => router.dismissTo('/infra') }, { label: L?.short ?? '？', onPress: () => router.dismissTo(layerHref) }, { label: e.label }]} />
          <Text style={[T.titleL, { color: C.ink }]}>{e.label}</Text>
          <Formal v={e.formal} />
          <Text style={[T.sub, { color: C.sub, marginTop: 2 }]}>{e.say}</Text>
          <View style={s.seg} accessibilityRole="tablist">
            {(['rel', 'mech'] as const).map((k) => {
              const on = tab === k;
              return (
                <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setTab(k)} style={[s.segBtn, on && { backgroundColor: C.acc }]}>
                  <Text style={[s.segText, on && { color: C.onAcc, fontWeight: '700' }]}>{k === 'rel' ? '関係' : secondTab(e)}</Text>
                </Pressable>
              );
            })}
          </View>
          {tab === 'rel' ? <RelationMap e={e} width={w} still={still} onPick={onPick} /> : <Mechanism e={e} width={w} still={still} />}
        </View>
        {pick && <View style={{ height: 320 }} />}
      </ScrollView>
      {pick && <LinkSheet l={pick} onClose={() => setPick(null)} go={go} ext={ext} />}
    </View>
  );
}

function Mechanism({ e, width, still }: { e: Element; width: number; still: boolean }) {
  if (e.motion) return <MotionPlayer key={e.id} m={e.motion} width={width} still={still} label={e.label} />;
  if (e.structure) return <StructureView key={e.id} st={e.structure} />;
  if (e.compare)
    return (
      <View style={{ gap: 10 }}>
        <View style={s.card}><CompareTable cmp={e.compare} /></View>
        <Text style={s.note}>● 違いが大きい所</Text>
      </View>
    );
  return null;
}

/** 構造：欄を押すとその欄の説明が出る */
function StructureView({ st }: { st: Structure }) {
  const [f, setF] = useState(0);
  const modes = st.kind === 'fields' ? Object.keys(st.modes) : [];
  const [mode, setMode] = useState(modes[0]);
  if (st.kind === 'fqdn') {
    const p = st.parts[f];
    return (
      <View style={{ gap: 12 }}>
        <View style={[s.card, { alignItems: 'center' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            {st.parts.map((q, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
                {i > 0 && <Text style={[s.fq, { color: C.dim, paddingHorizontal: 1 }]}>.</Text>}
                <Pressable accessibilityRole="button" accessibilityState={{ selected: i === f }} onPress={() => setF(i)} style={[s.fqBtn, { borderBottomColor: i === f ? C.acc : C.line2 }]}>
                  <Text style={[s.fq, { color: i === f ? C.acc : C.ink }]}>{q.t}</Text>
                </Pressable>
              </View>
            ))}
          </View>
          <View style={s.fqCap}><Text style={s.note}>← 下の階層</Text><Text style={s.note}>上の階層 →</Text></View>
        </View>
        <View style={s.card}>
          <Text style={s.cardHead}>{p.name}　<Text style={{ color: C.sub, fontWeight: '400' }}>{p.t}</Text></Text>
          <Text style={[T.body, { color: C.ink }]}>{p.say}</Text>
        </View>
        <Text style={s.note}>{st.foot}。欄を押すと説明が変わる</Text>
      </View>
    );
  }
  const fs = st.modes[mode];
  const p = fs[f];
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 8, display: modes.length > 1 ? 'flex' : 'none' }}>
        {modes.map((m) => {
          const on = m === mode;
          return (
            <Pressable key={m} onPress={() => setMode(m)} style={[s.chip, on && { backgroundColor: C.acc, borderColor: C.acc }]} accessibilityRole="button" accessibilityState={{ selected: on }}>
              <Text style={[s.chipText, on && { color: C.onAcc, fontWeight: '700' }]}>{m}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={[s.card, { gap: 6, padding: 14 }]}>
        {fs.map((q, i) => (
          <Pressable key={i} onPress={() => setF(i)} style={[s.field, i === f && { borderColor: C.acc, borderWidth: 2 }]} accessibilityRole="button" accessibilityState={{ selected: i === f }}>
            <Text style={s.fieldV}>{q.v}</Text>
            <Text style={s.fieldN}>{q.name}</Text>
          </Pressable>
        ))}
      </View>
      <View style={s.card}>
        <Text style={s.cardHead}>{p.name}</Text>
        <Text style={[T.body, { color: C.ink }]}>{p.say}</Text>
      </View>
    </View>
  );
}

/** 中の要素を押したときのシート（末端・用語・比較・②へ・別の層） */
function LinkSheet({ l, onClose, go, ext }: { l: Link; onClose: () => void; go: (id: string) => void; ext: (where: string, to?: string) => void }) {
  const title = linkLabel(l);
  switch (l.type) {
    case 'leaf':
      return (
        <Sheet title={title} tag={<OutlineTag label="この中だけの言葉" />} onClose={onClose}>
          <Text style={[T.body, { color: C.ink }]}>{l.say}</Text>
          {l.ex && <Mono>{l.ex}</Mono>}
        </Sheet>
      );
    case 'term':
      return (
        <Sheet title={title} tag={<OutlineTag label="用語" />} onClose={onClose}>
          <Text style={[T.body, { color: C.ink }]}>{l.say}</Text>
          {l.ex && <Mono>{l.ex}</Mono>}
          <Text style={[T.caption, { color: C.sub, fontWeight: '400' }]}>ほかに使われている所</Text>
          <View style={s.chips}>
            {l.used.map((u, i) =>
              u.to ? (
                <Pressable key={i} onPress={() => go(u.to!)} style={s.chip} accessibilityRole="button"><Text style={s.chipText}>{u.label} ›</Text></Pressable>
              ) : (
                <View key={i} style={s.chip}><Text style={[s.chipText, { color: C.sub }]}>{u.label}</Text></View>
              ),
            )}
          </View>
        </Sheet>
      );
    case 'cmp':
      return (
        <Sheet title={title} tag={<OutlineTag label="似た仕組みと比べる" />} onClose={onClose}>
          <CompareTable cmp={l.cmp} />
          {l.to ? <SecondaryButton label={`${labelOf(l.to)}へ移る`} onPress={() => go(l.to!)} /> : l.go ? <SecondaryButton label={`${l.go.layer}の${l.go.label}へ移る`} onPress={() => ext(l.go!.layer, l.go!.to)} /> : null}
        </Sheet>
      );
    case 'crypto':
      return (
        <Sheet title={title} tag={<OutlineTag label="②へ" color="#B9A3F0" border={KIND.proto.color} />} onClose={onClose}>
          <Text style={[T.body, { color: C.ink }]}>{l.say}</Text>
          <SecondaryButton label="Cryptoで見る" onPress={() => ext('Crypto')} />
        </Sheet>
      );
    case 'ext':
      return (
        <Sheet title={title} tag={<OutlineTag label={l.go.layer} />} onClose={onClose}>
          <Text style={[T.body, { color: C.ink }]}>{`${l.go.layer}の要素。移ると中心が入れ替わり、${l.go.layer}の${l.go.label}のマップになる。`}</Text>
          <PrimaryButton label={`${l.go.label}へ移る`} sub={l.go.layer} onPress={() => ext(l.go.layer, l.go.to)} />
        </Sheet>
      );
    default:
      return null;
  }
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  body: { paddingBottom: 32, alignItems: 'center' },
  wrap: { paddingHorizontal: 20, gap: 4, maxWidth: 430, width: '100%' },
  backTo: { fontSize: 13, color: C.acc, paddingVertical: 4 },
  seg: { flexDirection: 'row', gap: 4, padding: 4, backgroundColor: C.lift, borderRadius: 12, marginVertical: 12 },
  segBtn: { flex: 1, height: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segText: { fontSize: 14, fontWeight: '500', color: C.ink },
  card: { backgroundColor: C.face, borderWidth: 1, borderColor: C.line, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 16, gap: 4 },
  cardHead: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: C.acc },
  note: { fontSize: 12, lineHeight: 16, color: C.sub },
  fq: { fontFamily: MONO, fontSize: 20, lineHeight: 28, fontWeight: '700' },
  fqBtn: { borderBottomWidth: 3, paddingHorizontal: 4, paddingTop: 10, minHeight: 44, justifyContent: 'flex-end' },
  fqCap: { flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch', marginTop: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 12, backgroundColor: C.face, borderWidth: 1, borderColor: C.line2, minHeight: 36, justifyContent: 'center' },
  chipText: { fontSize: 13, lineHeight: 18, color: C.ink },
  field: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, minHeight: 48, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, backgroundColor: C.lift, borderWidth: 1, borderColor: C.line2 },
  fieldV: { fontFamily: MONO, fontSize: 14, lineHeight: 20, fontWeight: '600', color: C.ink, flexShrink: 1 },
  fieldN: { fontSize: 13, fontWeight: '600', color: C.sub },
});
