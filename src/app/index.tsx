import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LayerStack } from '../components/LayerStack';
import { NextIcon, SearchIcon } from '../components/Icons';
import { TodayWord } from '../components/TodayWord';
import { useToast } from '../components/Toast';
import { ELEMENTS } from '../data/infra';
import { useReducedMotion } from '../lib/motion';
import { QUIZ_COUNT, loadWrong } from '../lib/quiz';
import { todayWords } from '../lib/today';
import { C } from '../theme';

const WEEK = ['日', '月', '火', '水', '木', '金', '土'];
const FIELDS = [
  { name: 'Infra', go: '/infra' as const },
  { name: 'Crypto' },
  { name: 'Attack' },
  { name: 'GRC' },
];

// ホーム：今日の一語を大きく。その下に問題・ビジュアライズ・分野。囲みは使わず、文字と細い線で区切る
export default function Home() {
  const inset = useSafeAreaInsets();
  const toast = useToast();
  const still = useReducedMotion();
  const W = Math.min(useWindowDimensions().width, 430);
  const [wrong, setWrong] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  useFocusEffect(
    useCallback(() => {
      loadWrong().then(setWrong);
    }, []),
  );
  const words = todayWords(wrong);
  const now = new Date();
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => setPage(Math.round(e.nativeEvent.contentOffset.x / W));
  const nInfra = Object.keys(ELEMENTS).length;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: inset.top }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 48 + inset.bottom, width: W, alignSelf: 'center' }}>
        <View style={s.top}>
          <Text style={s.brand}>セキスペ つながり</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="検索" onPress={() => toast('検索はまだない')} hitSlop={8}>
            <SearchIcon color={C.ink} />
          </Pressable>
        </View>

        <View style={s.pad}>
          <Text style={s.cap}>{`${now.getMonth() + 1}月${now.getDate()}日 ${WEEK[now.getDay()]}曜日`}</Text>
          <View style={s.titleRow}>
            <Text style={s.title}>今日の一語</Text>
            <Text style={s.count}>{`${page + 1} / ${words.length}`}</Text>
          </View>
        </View>

        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={32}>
          {words.map((w, i) => {
            const e = ELEMENTS[w.id];
            return (
              <Pressable key={w.id} onPress={() => router.push(`/infra/element/${w.id}`)} accessibilityRole="link" style={{ width: W }}>
                <TodayWord id={w.id} width={W} still={still || i !== page} />
                <View style={[s.pad, { gap: 6, marginTop: 4 }]}>
                  <Text style={s.say}>{e.say}</Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        <Pressable onPress={() => router.push('/quiz/play')} accessibilityRole="button" accessibilityLabel={`問題を${QUIZ_COUNT}問`} style={({ pressed }) => [s.section, pressed && s.pressed]}>
          <Text style={s.cap}>問題</Text>
          <View style={s.quizRow}>
            <Text style={s.quizNum}>{QUIZ_COUNT}</Text>
            <Text style={[s.quizLead, { flex: 1 }]}>問</Text>
            <View style={s.go}>
              <NextIcon color={C.onAcc} size={22} />
            </View>
          </View>
        </Pressable>

        <Pressable onPress={() => router.push('/visual')} accessibilityRole="button" accessibilityLabel="ビジュアライズ" style={({ pressed }) => [s.section, { paddingHorizontal: 0 }, pressed && s.pressed]}>
          <Text style={[s.cap, s.pad]}>ビジュアライズ</Text>
          <LayerStack width={W - 20} still={still} />
          <View style={[s.pad, s.visRow]}>
            <NextIcon color={C.ink} size={22} />
          </View>
        </Pressable>

        <View style={s.section}>
          <Text style={s.cap}>分野</Text>
          {FIELDS.map((f) => (
            <Pressable key={f.name} disabled={!f.go} onPress={() => f.go && router.push(f.go)} accessibilityRole="button" accessibilityLabel={f.go ? f.name : `${f.name}。準備中`} style={({ pressed }) => [s.field, pressed && s.pressed]}>
              <Text style={[s.fieldName, !f.go && { color: C.faint }]}>{f.name}</Text>
              <Text style={[s.sub, { color: f.go ? C.sub : C.faint }]}>{f.go ? `${nInfra}` : '—'}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  top: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  brand: { fontSize: 15, fontWeight: '800', color: C.ink, letterSpacing: 0.2 },
  pad: { paddingHorizontal: 20 },
  cap: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: C.dim },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 4 },
  title: { fontSize: 32, lineHeight: 40, fontWeight: '800', color: C.ink, letterSpacing: -0.4 },
  count: { fontSize: 13, fontWeight: '600', color: C.sub, fontVariant: ['tabular-nums'] },
  say: { fontSize: 16, lineHeight: 26, color: C.ink },
  sub: { fontSize: 13, lineHeight: 20, color: C.sub },
  section: { marginTop: 40, paddingTop: 16, paddingHorizontal: 20, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line2 },
  pressed: { backgroundColor: C.face },
  quizRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 14, marginTop: 2 },
  quizNum: { fontSize: 112, lineHeight: 112, fontWeight: '900', color: C.ink, letterSpacing: -6 },
  quizLead: { fontSize: 28, lineHeight: 36, fontWeight: '800', color: C.ink, paddingBottom: 14 },
  go: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.acc, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  visRow: { flexDirection: 'row', justifyContent: 'flex-end', paddingBottom: 18, marginTop: -8 },
  field: { flexDirection: 'row', alignItems: 'baseline', gap: 14, paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  fieldName: { fontSize: 26, lineHeight: 32, fontWeight: '800', color: C.ink, flex: 1 },
});
