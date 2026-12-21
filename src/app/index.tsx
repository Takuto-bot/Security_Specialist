import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect, Text as SText } from 'react-native-svg';
import { LayerStack } from '../components/LayerStack';
import { NextIcon } from '../components/Icons';
import { OutlineTag, TopBar } from '../components/ui';
import { useFigureWidth } from '../lib/layout';
import { useReducedMotion } from '../lib/motion';
import { C, SVG_FONT, T } from '../theme';

// ホーム：何をするかを選ぶ。主役はビジュアライズ（動く図）。問題は中身が決まるまで準備中
export default function Home() {
  const inset = useSafeAreaInsets();
  const w = useFigureWidth();
  const still = useReducedMotion();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: inset.top }}>
      <TopBar />
      <ScrollView contentContainerStyle={s.body}>
        <View style={s.head}>
          <Text style={s.title}>{'セキスペ\nつながり'}</Text>
          <Text style={[T.sub, { color: C.sub }]}>情報処理安全確保支援士の勉強</Text>
        </View>

        <Pressable onPress={() => router.push('/visual')} style={({ pressed }) => [s.hero, pressed && s.pressed]} accessibilityRole="button" accessibilityLabel="ビジュアライズ。層と用語のつながりを、動く図で覚える">
          <View style={s.art}>
            <LayerStack width={w - 2} still={still} />
          </View>
          <View style={s.heroFoot}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.heroName}>ビジュアライズ</Text>
              <Text style={[T.sub, { color: C.sub }]}>層と用語のつながりを、動く図で覚える</Text>
            </View>
            <View style={s.go}>
              <NextIcon color={C.onAcc} size={20} />
            </View>
          </View>
        </Pressable>

        <Pressable onPress={() => router.push('/quiz')} style={({ pressed }) => [s.quiz, pressed && s.pressed]} accessibilityRole="button" accessibilityLabel="問題。準備中">
          <QuizArt />
          <View style={{ flex: 1, gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={s.quizName}>問題</Text>
              <OutlineTag label="準備中" />
            </View>
            <Text style={[T.sub, { color: C.sub }]}>クイズで、覚えたか確かめる</Text>
          </View>
          <NextIcon color={C.dim} size={18} />
        </Pressable>
      </ScrollView>
    </View>
  );
}

/** 問題の絵：重なったカード。いちばん上に「？」 */
function QuizArt() {
  return (
    <Svg fontFamily={SVG_FONT} width={64} height={64} viewBox="0 0 64 64">
      <Rect x={14} y={6} width={40} height={50} rx={8} fill={C.bg} stroke={C.line2} transform="rotate(10 34 31)" />
      <Rect x={10} y={8} width={40} height={50} rx={8} fill={C.face} stroke={C.line3} transform="rotate(-6 30 33)" />
      <Rect x={12} y={8} width={40} height={50} rx={8} fill={C.lift} stroke={C.dim} />
      <SText x={32} y={42} fill={C.ink} fontSize={26} fontWeight="700" textAnchor="middle">？</SText>
    </Svg>
  );
}

const s = StyleSheet.create({
  body: { paddingHorizontal: 20, paddingBottom: 40, gap: 14, maxWidth: 430, width: '100%', alignSelf: 'center' },
  head: { gap: 8, paddingTop: 8, paddingBottom: 14 },
  title: { fontSize: 40, lineHeight: 46, fontWeight: '800', color: C.ink, letterSpacing: -0.5 },
  hero: { backgroundColor: C.face, borderWidth: 1, borderColor: C.line, borderRadius: 24, overflow: 'hidden' },
  art: { paddingTop: 14, paddingBottom: 4 },
  heroFoot: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 6, paddingBottom: 20 },
  heroName: { fontSize: 24, lineHeight: 32, fontWeight: '700', color: C.ink },
  go: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.acc, alignItems: 'center', justifyContent: 'center' },
  quiz: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 16, paddingHorizontal: 18, backgroundColor: C.face, borderWidth: 1, borderColor: C.line, borderRadius: 20 },
  quizName: { fontSize: 20, lineHeight: 28, fontWeight: '700', color: C.ink },
  pressed: { backgroundColor: C.lift },
});
