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
import { C } from '../theme';

const BTN_H = 76;

// ホーム：背景いっぱいに用語のコードが打ち込まれていく。左上にロゴと名前（SEC）、下に始めるボタン。
// ボタンを押すと、シアンの面が画面いっぱいに広がって、そのまま問題へ
export default function Home() {
  const inset = useSafeAreaInsets();
  const still = useReducedMotion();
  const { width: sw, height: sh } = useWindowDimensions();
  const [gen, setGen] = useState<null | { fn: () => Line }>(null);
  const [focused, setFocused] = useState(true);
  const [btn, setBtn] = useState({ x: 20, y: sh - BTN_H - 32, w: sw - 40 });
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
    const { x, y, width } = e.nativeEvent.layout;
    setBtn({ x, y, w: width });
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={[StyleSheet.absoluteFill, { paddingTop: inset.top + 88, paddingBottom: inset.bottom + BTN_H + 56 }]}>
        {gen && <CodeStream gen={gen.fn} running={focused} still={still} />}
      </View>

      <View style={{ position: 'absolute', top: inset.top + 22, left: 24, flexDirection: 'row', alignItems: 'flex-end', gap: 14 }}>
        <Logo size={44} />
        <Wordmark still={still} />
      </View>

      <Pressable onLayout={onBtn} onPress={start} accessibilityRole="button" accessibilityLabel="問題をはじめる" style={({ pressed }) => [s.btn, { bottom: inset.bottom + 28 }, pressed && { backgroundColor: C.accPressed }]}>
        <Text style={s.btnText}>はじめる</Text>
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
          height: grow.interpolate({ inputRange: [0, 1], outputRange: [BTN_H, sh] }),
        }}
      />
    </View>
  );
}

/** キーボードの Enter の記号 */
function EnterMark() {
  return (
    <Svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke={C.onAcc} strokeWidth={2.6} strokeLinecap="square">
      <Path d="M20 4v9H5" />
      <Path d="M9 8.5L4.5 13 9 17.5" />
    </Svg>
  );
}

const s = StyleSheet.create({
  btn: { position: 'absolute', left: 20, right: 20, height: BTN_H, backgroundColor: C.acc, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
  btnText: { fontSize: 24, lineHeight: 30, fontWeight: '900', color: C.onAcc, letterSpacing: 1 },
});
