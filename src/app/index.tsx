import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View, type GestureResponderEvent } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CodeStream } from '../components/CodeStream';
import { Logo } from '../components/Logo';
import { ND, TopFade, useAnim } from '../components/Quiz';
import { TermSpace, type TermSpaceHandle } from '../components/TermSpace';
import { Wordmark } from '../components/Wordmark';
import { ELEMENTS } from '../data/infra';
import { useReducedMotion } from '../lib/motion';
import { loadWrong } from '../lib/quiz';
import { type Line, makeStream } from '../lib/stream';
import { strokeable } from '../lib/strokeFont';
import { C, MONO } from '../theme';

/** 背景のコードの文字の幅（13pt の等幅。英数字と、それ以外の全角） */
const CH_W = 7.83;
const CH_W_WIDE = 13;
const LH = 22;
const clean = (s: string) => s.replace(/\u200b/g, '');
const wordOk = (s: string) => strokeable(s) && s.length >= 2 && s.length <= 7;

/** 立体にできる語（英数字だけの用語）を、用語のデータから集める */
function spaceWords(): string[] {
  const out = new Set<string>();
  for (const e of Object.values(ELEMENTS)) {
    const names = [e.label, ...e.links.map((l) => ('label' in l ? (l.label ?? '') : ''))].map(clean);
    names.filter(wordOk).forEach((n) => out.add(n));
  }
  return [...out].sort(() => Math.random() - 0.5);
}

// ホーム：画面いっぱいの背景で、用語のコードがずっと打ち込まれていく。その奥に「用語の宇宙」（TermSpace）。
// 打ち終わった行に英数字の用語があれば、その語が行から奥へ飛んで宇宙に加わる。左上にロゴと名前（SEC）。
// ボタンは置かず、画面のどこを押しても問題へ進む：押した所に光の輪が広がり、カメラが奥へ突っ込んでから移る
export default function Home() {
  const inset = useSafeAreaInsets();
  const still = useReducedMotion();
  const { height: sh } = useWindowDimensions();
  const [gen, setGen] = useState<null | { fn: () => Line; hot: string[] }>(null);
  const going = useRef(false);
  const space = useRef<TermSpaceHandle>(null);
  const lastLaunch = useRef(0);
  const hint = useAnim(1);
  /** コード・ロゴ・一言の濃さ。飛びこむときに消し、戻ってきたら出す */
  const ui = useAnim(1);
  const words = useMemo(() => spaceWords(), []);
  const codeBottom = inset.bottom + 44;

  useFocusEffect(
    useCallback(() => {
      going.current = false;
      space.current?.setActive(true);
      space.current?.back();
      Animated.timing(ui, { toValue: 1, duration: still ? 0 : 500, delay: still ? 0 : 200, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start();
      loadWrong().then((w) => setGen((g) => g ?? { fn: makeStream(w), hot: w.map((id) => clean(ELEMENTS[id]?.label ?? '')).filter(wordOk) }));
      return () => space.current?.setActive(false);
    }, [ui, still]),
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

  /** 打ち終わった行から、立体にできる用語を1つ選んで奥へ飛ばす（続けて飛びすぎないよう間をあける） */
  const onLine = (line: Line) => {
    const now = Date.now();
    if (now - lastLaunch.current < 900) return;
    let x = 24;
    for (const tok of line) {
      const word = tok.t.trim();
      if (tok.k === 'term' && wordOk(word)) {
        const lead = tok.t.length - tok.t.trimStart().length;
        const wpx = word.length * CH_W;
        lastLaunch.current = now;
        // 打ち終わった行は、いちばん下の行の位置にある
        space.current?.launch(word, x + lead * CH_W + wpx / 2, sh - codeBottom - LH / 2);
        return;
      }
      x += [...tok.t].reduce((a, c) => a + (/[\u0000-\u007f]/.test(c) ? CH_W : CH_W_WIDE), 0);
    }
  };

  const start = (e: GestureResponderEvent) => {
    if (going.current) return;
    going.current = true;
    const { pageX, pageY } = e.nativeEvent;
    space.current?.burst(pageX, pageY);
    // コードとロゴは先に消え、押した所の語の箱へカメラが飛びこむ
    Animated.timing(ui, { toValue: 0, duration: still ? 0 : 360, delay: still ? 0 : 80, easing: Easing.in(Easing.quad), useNativeDriver: ND }).start();
    space.current?.warp(() => router.push('/quiz/play'), pageX, pageY);
  };

  return (
    <Pressable onPress={start} accessibilityRole="button" accessibilityLabel="問題をはじめる" style={{ flex: 1, backgroundColor: C.bg }}>
      {gen && <TermSpace ref={space} seed={words} hot={gen.hot} still={still} />}

      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: ui }]}>
        {/* 背景：コードは問題へ移っても止めない（戻ってきたとき、打ちかけの続きから） */}
        <View style={[StyleSheet.absoluteFill, { paddingTop: inset.top, paddingBottom: codeBottom }]}>
        {gen && (
          <CodeStream
            gen={gen.fn}
            running
            still={still}
            onLine={onLine}
          />
        )}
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
      </Animated.View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  hint: { position: 'absolute', left: 24, fontFamily: MONO, fontSize: 13, lineHeight: 20, color: C.sub },
});
