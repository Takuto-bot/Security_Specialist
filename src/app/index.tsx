import { useCallback, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { CodeStream } from '../components/CodeStream';
import { Logo } from '../components/Logo';
import { useAnim } from '../components/Quiz';
import { Wordmark } from '../components/Wordmark';
import { useReducedMotion } from '../lib/motion';
import { loadWrong } from '../lib/quiz';
import { type Line, makeStream } from '../lib/stream';
import { C, MONO } from '../theme';

const BTN_H = 76;

// ホーム：背景いっぱいに用語のコードが打ち込まれていく。左上にロゴと名前（SEC）、下の端に始める帯。
// ボタンを押すと、シアンの面が画面いっぱいに広がって、そのまま問題へ
export default function Home() {
  const inset = useSafeAreaInsets();
  const still = useReducedMotion();
  const { width: sw, height: sh } = useWindowDimensions();
  const [gen, setGen] = useState<null | { fn: () => Line }>(null);
  const [focused, setFocused] = useState(true);
  const [btn, setBtn] = useState({ x: 0, y: sh - BTN_H, w: sw, h: BTN_H });
  const grow = useAnim(0);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      loadWrong().then((w) => setGen((g) => g ?? { fn: makeStream(w) }));
      return () => {
        // 問題へ移ったら、広げた面を元に戻しておく（戻ったときは普段のホーム）
        setFocused(false);
        grow.setValue(0);
      };
    }, [grow]),
  );

  const start = () => {
    Animated.timing(grow, { toValue: 1, duration: still ? 0 : 460, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start(() => router.push('/quiz/play'));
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

      {/* 押したとき：ボタンの形から画面いっぱいへ広がる面 */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          backgroundColor: C.acc,
          opacity: grow.interpolate({ inputRange: [0, 0.01, 1], outputRange: [0, 1, 1] }),
          left: grow.interpolate({ inputRange: [0, 1], outputRange: [btn.x, 0] }),
          top: grow.interpolate({ inputRange: [0, 1], outputRange: [btn.y, 0] }),
          width: grow.interpolate({ inputRange: [0, 1], outputRange: [btn.w, sw] }),
          height: grow.interpolate({ inputRange: [0, 1], outputRange: [btn.h, sh] }),
        }}
      />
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
