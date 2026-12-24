import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CodeStream } from '../components/CodeStream';
import { Logo } from '../components/Logo';
import { ND, TopFade, useAnim } from '../components/Quiz';
import { Wordmark } from '../components/Wordmark';
import { useReducedMotion } from '../lib/motion';
import { loadWrong } from '../lib/quiz';
import { type Line, makeStream } from '../lib/stream';
import { C, MONO } from '../theme';

// ホーム：画面いっぱいの背景で、用語のコードがずっと打ち込まれていく。左上にロゴと名前（SEC）。
// ボタンは置かず、画面のどこを押しても問題へ進む。下の端に、そのことを示すコメントを1行だけ出す
export default function Home() {
  const inset = useSafeAreaInsets();
  const still = useReducedMotion();
  const [gen, setGen] = useState<null | { fn: () => Line }>(null);
  const going = useRef(false);
  const hint = useAnim(1);

  useFocusEffect(
    useCallback(() => {
      going.current = false;
      loadWrong().then((w) => setGen((g) => g ?? { fn: makeStream(w) }));
    }, []),
  );

  // 下の一言は、ゆっくり明るくなったり暗くなったりする
  useEffect(() => {
    if (still) return hint.setValue(1);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(hint, { toValue: 0.35, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
        Animated.timing(hint, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [still, hint]);

  const start = () => {
    if (going.current) return;
    going.current = true;
    router.push('/quiz/play');
  };

  return (
    <Pressable onPress={start} accessibilityRole="button" accessibilityLabel="問題をはじめる" style={{ flex: 1, backgroundColor: C.bg }}>
      {/* 背景：コードは問題へ移っても止めない（戻ってきたとき、打ちかけの続きから） */}
      <View style={[StyleSheet.absoluteFill, { paddingTop: inset.top, paddingBottom: inset.bottom + 44 }]}>
        {gen && <CodeStream gen={gen.fn} running still={still} />}
        <TopFade height={inset.top + 110} />
      </View>

      <View style={{ position: 'absolute', top: inset.top + 22, left: 24, flexDirection: 'row', alignItems: 'flex-end', gap: 14 }}>
        <Logo size={44} />
        <Wordmark still={still} />
      </View>

      <Animated.Text style={[s.hint, { bottom: inset.bottom + 14, opacity: hint }]}>
        <Text style={{ color: C.acc }}>{'// '}</Text>
        画面をタップしてはじめる
      </Animated.Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  hint: { position: 'absolute', left: 24, fontFamily: MONO, fontSize: 13, lineHeight: 20, color: C.sub },
});
