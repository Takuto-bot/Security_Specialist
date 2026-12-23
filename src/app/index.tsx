import { useCallback, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { CodeStream } from '../components/CodeStream';
import { Logo } from '../components/Logo';
import { Trails, type TrailsHandle } from '../components/Trails';
import { useAnim } from '../components/Quiz';
import { Wordmark } from '../components/Wordmark';
import { useReducedMotion } from '../lib/motion';
import { loadWrong } from '../lib/quiz';
import { type Line, makeStream } from '../lib/stream';
import { easeInOut } from '../components/Trails';
import { C, MONO } from '../theme';

const BTN_H = 76;

// ホーム：背景いっぱいに用語のコードが打ち込まれていく。左上にロゴと名前（SEC）、下の端に始める帯。
// ボタンを押すと、帯の上を光が ↵ から › へ走り、横一本の光が画面を上へ抜けてコードを消す。抜けきったら問題へ
export default function Home() {
  const inset = useSafeAreaInsets();
  const still = useReducedMotion();
  const { width: sw, height: sh } = useWindowDimensions();
  const [gen, setGen] = useState<null | { fn: () => Line }>(null);
  const [focused, setFocused] = useState(true);
  const [btn, setBtn] = useState({ x: 0, y: sh - BTN_H, w: sw, h: BTN_H });
  const wipe = useAnim(0);
  const fx = useRef<TrailsHandle>(null);
  const going = useRef(false);
  /** 光の線が上へ抜けて止まる高さ（ロゴのすぐ下） */
  const topY = inset.top + 76;

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      loadWrong().then((w) => setGen((g) => g ?? { fn: makeStream(w) }));
      return () => {
        // 問題へ移ったら、広げた面を元に戻しておく（戻ったときは普段のホーム）
        setFocused(false);
        wipe.setValue(0);
        fx.current?.clear();
        going.current = false;
      };
    }, [wipe]),
  );

  const start = () => {
    if (going.current) return;
    going.current = true;
    const cy = btn.y + BTN_H / 2;
    // 1. 帯の上を、光が ↵ から › へ走る
    fx.current?.comet([[sw - 40, cy], [30, cy]], { dur: 240, width: 3, ease: easeInOut });
    // 2. 横一本の光が画面を上へ抜ける。通った所から下はコードが消える（黒い幕が光について上がる）
    const rise = still ? 0 : 420;
    setTimeout(() => {
      fx.current?.sweep((k) => ({ y: btn.y + (topY - btn.y) * k, x1: 0, x2: sw }), { dur: rise, onEnd: () => router.push('/quiz/play') });
      Animated.timing(wipe, { toValue: 1, duration: rise, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start();
    }, still ? 0 : 200);
  };
  const onBtn = (e: LayoutChangeEvent) => {
    const { x, y, width, height } = e.nativeEvent.layout;
    setBtn({ x, y, w: width, h: height });
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={[StyleSheet.absoluteFill, { paddingTop: inset.top + 88, paddingBottom: inset.bottom + BTN_H + 12 }]}>
        {gen && <CodeStream gen={gen.fn} running={focused} still={still} />}
      </View>

      <View style={{ position: 'absolute', top: inset.top + 22, left: 24, flexDirection: 'row', alignItems: 'flex-end', gap: 14 }}>
        <Logo size={44} />
        <Wordmark still={still} />
      </View>

      {/* はじめる：画面の下の端に付いた、コードの最後の行のような帯 */}
      <Pressable onLayout={onBtn} onPress={start} accessibilityRole="button" accessibilityLabel="問題をはじめる" style={({ pressed }) => [s.btn, { height: BTN_H + inset.bottom, paddingBottom: inset.bottom }, pressed && { backgroundColor: C.key }]}>
        <Text style={s.prompt}>›</Text>
        <Text style={s.btnText}>はじめる</Text>
        <View style={s.block} />
        <View style={{ flex: 1 }} />
        <EnterMark />
      </Pressable>

      {/* 押したとき：上へ抜ける光の下を隠す黒い幕。光と同じ速さで上がる */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: C.bg,
          height: wipe.interpolate({ inputRange: [0, 0.001, 1], outputRange: [0, sh - btn.y, sh - topY] }),
        }}
      />
      <Trails ref={fx} still={still} />
    </View>
  );
}

/** キーボードの Enter の記号 */
function EnterMark() {
  return (
    <Svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke={C.acc} strokeWidth={2.4} strokeLinecap="square">
      <Path d="M20 4v9H5" />
      <Path d="M9 8.5L4.5 13 9 17.5" />
    </Svg>
  );
}

const s = StyleSheet.create({
  btn: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.lineHi, borderTopWidth: 1, borderTopColor: C.key, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24 },
  prompt: { fontFamily: MONO, fontSize: 22, lineHeight: 30, fontWeight: '800', color: C.acc, marginRight: 12 },
  btnText: { fontSize: 22, lineHeight: 30, fontWeight: '900', color: C.ink },
  block: { width: 11, height: 24, marginLeft: 4, backgroundColor: C.acc },
});
