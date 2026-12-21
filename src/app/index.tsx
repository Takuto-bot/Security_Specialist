import { useCallback, useEffect, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PlayIcon, SearchIcon } from '../components/Icons';
import { EASE, ND, useAnim } from '../components/Quiz';
import { useToast } from '../components/Toast';
import { ELEMENTS } from '../data/infra';
import { useReducedMotion } from '../lib/motion';
import { QUIZ_COUNT, loadWrong } from '../lib/quiz';
import { firstWord, neighbors } from '../lib/today';
import { C, MONO } from '../theme';

const GUTTER = 40;
const TYPE_MS = 55;
const em = (c: string) => (/[A-Z]/.test(c) ? 0.86 : /[a-z]/.test(c) ? 0.66 : /[0-9]/.test(c) ? 0.7 : /[\x00-\x7F]/.test(c) ? 0.45 : 1.04);

// ホーム：エディタの画面のように、左に行番号。用語を1つ大きく打ち込み、つながる語をツリーで出す。
// つながる語を押すと、その語へ移る（定義へ移るように）。上に通ってきた語の道すじ。下に10問
export default function Home() {
  const inset = useSafeAreaInsets();
  const toast = useToast();
  const still = useReducedMotion();
  const W = Math.min(useWindowDimensions().width, 430);
  const [trail, setTrail] = useState<string[]>([]);
  useFocusEffect(
    useCallback(() => {
      loadWrong().then((w) => setTrail((t) => (t.length ? t : [firstWord(w)])));
    }, []),
  );
  const cur = trail[trail.length - 1];
  const go = (id: string) => setTrail((t) => [...t.slice(-5), id]);
  const back = (i: number) => setTrail((t) => t.slice(0, i + 1));

  let n = 0;
  const L = () => ++n;
  const items = cur ? neighbors(cur) : [];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: inset.top }}>
      <ScrollView contentContainerStyle={{ width: W, alignSelf: 'center', paddingBottom: 40 + inset.bottom }}>
        <Row n={L()}>
          <View style={s.top}>
            <Text style={s.brand}>セキスペ つながり</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="検索" onPress={() => toast('検索はまだない')} hitSlop={8}>
              <SearchIcon color={C.ink} />
            </Pressable>
          </View>
        </Row>
        <Row n={L()}>
          <View style={s.crumbs}>
            {trail.map((id, i) => (
              <Pressable key={`${id}${i}`} onPress={() => back(i)} disabled={i === trail.length - 1} hitSlop={6} style={{ flexDirection: 'row' }}>
                {i > 0 && <Text style={s.crumbSep}>{' › '}</Text>}
                <Text style={[s.crumb, i === trail.length - 1 && { color: C.sub }]}>{ELEMENTS[id].label.replace(/\u200b/g, '')}</Text>
              </Pressable>
            ))}
          </View>
        </Row>

        {cur && (
          <>
            <Row n={L()} active>
              <TypeWord key={cur} text={ELEMENTS[cur].label.replace(/\u200b/g, '')} width={W - GUTTER - 20} still={still} />
            </Row>
            <Row n={L()}>
              <FadeIn key={`say${cur}`} delay={still ? 0 : 300} still={still}>
                <Text style={s.say}>{ELEMENTS[cur].say}</Text>
              </FadeIn>
            </Row>
            <Row n={L()} />
            {items.map((it, i) => (
              <Row key={`${cur}${it.label}`} n={L()}>
                <FadeIn delay={still ? 0 : 450 + i * 70} still={still} slide>
                  <Pressable onPress={() => it.id && go(it.id)} disabled={!it.id} accessibilityRole={it.id ? 'link' : undefined} hitSlop={6} style={({ pressed }) => [s.branch, pressed && { opacity: 0.5 }]}>
                    <Text style={s.tree}>{i === items.length - 1 ? '└─ ' : '├─ '}</Text>
                    <Text style={[s.leaf, !it.id && { color: C.dim, fontWeight: '500' }]}>{it.label}</Text>
                  </Pressable>
                </FadeIn>
              </Row>
            ))}
          </>
        )}

        <Row n={L()} />
        <Row n={L()} />
        <Row n={L()}>
          <Pressable onPress={() => router.push('/quiz/play')} accessibilityRole="button" accessibilityLabel={`問題を${QUIZ_COUNT}問`} style={({ pressed }) => [s.run, pressed && { opacity: 0.7 }]}>
            <Text style={s.runNum}>{QUIZ_COUNT}</Text>
            <Text style={s.runUnit}>問</Text>
            <View style={{ flex: 1 }} />
            <View style={s.play}>
              <PlayIcon color={C.onAcc} size={22} />
            </View>
          </Pressable>
        </Row>
      </ScrollView>
    </View>
  );
}

/** 1行：左に行番号。active の行はエディタの今いる行のように帯を敷く */
function Row({ n, active, children }: { n: number; active?: boolean; children?: React.ReactNode }) {
  return (
    <View style={[s.row, active && { backgroundColor: C.lineHi }]}>
      <Text style={[s.ln, active && { color: C.acc }]}>{n}</Text>
      <View style={{ flex: 1, paddingRight: 20 }}>{children ?? <View style={{ height: 22 }} />}</View>
    </View>
  );
}

/** 用語を1文字ずつ打ち込む。打ち終わってもカーソルが点滅して残る */
function TypeWord({ text, width, still }: { text: string; width: number; still: boolean }) {
  const chars = [...text];
  // 1行に収める。右にカーソルの分を空けておく
  const fs = Math.max(30, Math.min(112, (width - 16) / chars.reduce((a, c) => a + em(c), 0)));
  const [k, setK] = useState(still ? chars.length : 0);
  const blink = useAnim(1);
  useEffect(() => {
    if (still) return;
    const start = Date.now();
    const t = setInterval(() => {
      const v = Math.min(chars.length, Math.floor((Date.now() - start) / TYPE_MS) + 1);
      setK(v);
      if (v >= chars.length) clearInterval(t);
    }, 16);
    const loop = Animated.loop(Animated.sequence([Animated.timing(blink, { toValue: 0, duration: 480, useNativeDriver: ND }), Animated.timing(blink, { toValue: 1, duration: 480, useNativeDriver: ND })]));
    loop.start();
    return () => {
      clearInterval(t);
      loop.stop();
    };
  }, [chars.length, still, blink]);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: fs * 1.2 }} accessibilityLabel={text}>
      <Text numberOfLines={1} style={{ flexShrink: 1, fontSize: fs, lineHeight: fs * 1.2, fontWeight: '900', color: C.ink, letterSpacing: -fs * 0.03 }}>{chars.slice(0, k).join('')}</Text>
      <Animated.View style={{ width: Math.max(3, fs * 0.06), height: fs * 0.9, marginLeft: fs * 0.05, backgroundColor: C.acc, opacity: blink }} />
    </View>
  );
}

function FadeIn({ delay, still, slide, children }: { delay: number; still: boolean; slide?: boolean; children: React.ReactNode }) {
  const v = useAnim(still ? 1 : 0);
  useEffect(() => {
    if (!still) Animated.timing(v, { toValue: 1, duration: 380, delay, easing: EASE, useNativeDriver: ND }).start();
  }, [v, delay, still]);
  return <Animated.View style={{ opacity: v, transform: [{ translateX: slide ? v.interpolate({ inputRange: [0, 1], outputRange: [-14, 0] }) : 0 }] }}>{children}</Animated.View>;
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', minHeight: 30, paddingVertical: 4 },
  ln: { width: GUTTER, paddingRight: 14, textAlign: 'right', fontFamily: MONO, fontSize: 11, lineHeight: 22, color: C.line3 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 22 },
  brand: { fontSize: 15, lineHeight: 22, fontWeight: '800', color: C.ink },
  crumbs: { flexDirection: 'row', flexWrap: 'wrap', minHeight: 22, alignItems: 'center' },
  crumb: { fontFamily: MONO, fontSize: 12, lineHeight: 22, color: C.faint },
  crumbSep: { fontFamily: MONO, fontSize: 12, lineHeight: 22, color: C.line3 },
  say: { fontSize: 15, lineHeight: 24, color: C.sub },
  branch: { flexDirection: 'row', alignItems: 'baseline' },
  tree: { fontFamily: MONO, fontSize: 16, lineHeight: 26, color: C.line3 },
  leaf: { fontSize: 19, lineHeight: 26, fontWeight: '700', color: C.ink },
  run: { flexDirection: 'row', alignItems: 'flex-end', paddingVertical: 4 },
  runNum: { fontSize: 104, lineHeight: 104, fontWeight: '900', color: C.ink, letterSpacing: -6 },
  runUnit: { fontSize: 26, lineHeight: 34, fontWeight: '800', color: C.ink, marginLeft: 6, marginBottom: 10 },
  play: { width: 60, height: 60, borderRadius: 30, backgroundColor: C.acc, alignItems: 'center', justifyContent: 'center', marginBottom: 12, paddingLeft: 3 },
});
