import { useEffect, useState } from 'react';
import { Animated, Easing, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BRANCH_H, Branch, COL, LogRow, ND, Prompt, RunHead, TopFade, promptSize, useAnim } from '../../components/Quiz';
import { useReducedMotion } from '../../lib/motion';
import { useQuizSession } from '../../lib/quiz';
import { C } from '../../theme';

// 答える画面。問題・候補・答え合わせ・記録は useQuizSession が持ち、ここは見た目と動きだけ。
// 上に答えた問題の記録が積もり、下に今の問題（コメント）と答えの行。
// 候補は答えの行の › から1段下げてぶら下がり、行のどこを押しても選べる。10問おわったらホームへ戻る
export default function QuizPlay() {
  const inset = useSafeAreaInsets();
  const { width: sw, height: sh } = useWindowDimensions();
  const W = Math.min(sw, 430);
  const still = useReducedMotion();
  const quiz = useQuizSession();
  const { question: cur, phase, event } = quiz;
  const [ready, setReady] = useState(false);

  const intro = useAnim(0);
  const k0 = useAnim(0), k1 = useAnim(0), k2 = useAnim(0), k3 = useAnim(0);
  const keys = [k0, k1, k2, k3];
  const shake = useAnim(0);
  const dur = (ms: number) => (still ? 0 : ms);

  // 始まり：問題が選ばれたら、ホームから広がってきたシアンの面を答えの行へ縮める
  useEffect(() => {
    if (phase === 'loading') return;
    Animated.timing(intro, { toValue: 1, duration: dur(720), easing: Easing.inOut(Easing.cubic), useNativeDriver: ND }).start(() => setReady(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase === 'loading']);

  // 仕組みからの合図に合わせて動かす
  useEffect(() => {
    if (!ready) return;
    const show = (from: number, gap: number, ms: number) => {
      keys.forEach((k) => k.setValue(from));
      Animated.stagger(dur(gap), keys.map((k) => Animated.timing(k, { toValue: 1, duration: dur(ms), easing: Easing.out(Easing.cubic), useNativeDriver: ND }))).start();
    };
    if (event.kind === 'question') {
      shake.setValue(0);
      show(0, 50, 260);
    } else if (event.kind === 'step') {
      show(0.3, 30, 200);
    } else if (event.kind === 'wrong') {
      Animated.timing(shake, { toValue: 1, duration: dur(420), useNativeDriver: ND }).start();
    } else if (event.kind === 'finished') {
      router.dismissTo('/');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.seq, ready]);

  // 答えが出たら少し見せてから次の問題へ（まちがえたときは答えを読む間を長めに）
  useEffect(() => {
    if (phase !== 'right' && phase !== 'wrong') return;
    const t = setTimeout(quiz.advance, phase === 'right' ? 900 : 1700);
    return () => clearTimeout(t);
  });

  const fs = cur ? promptSize(cur.answer, W) : 44;
  const bottom = inset.bottom + 18;
  // 答えの行の高さの真ん中（始まりの面がここへ縮む）
  const promptY = sh - bottom - BRANCH_H - (fs + 22) / 2;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flex: 1, width: W, alignSelf: 'center', paddingTop: inset.top + 8, paddingBottom: bottom }}>
        {/* 答えた問題の記録。新しいものが下に積もり、古いものは上で薄れて消える */}
        <View style={{ flex: 1, overflow: 'hidden', justifyContent: 'flex-end' }}>
          {quiz.log.map((item, i) => (
            <LogRow key={i} item={item} age={quiz.log.length - 1 - i} />
          ))}
          <TopFade />
        </View>

        {ready && cur && phase !== 'finished' && (
          <View style={{ paddingTop: 20 }}>
            <RunHead still={still} />
            <Text style={{ paddingLeft: COL, paddingRight: 22, marginTop: 8, fontSize: 15, lineHeight: 23, fontWeight: '700', color: C.ink }}>
              <Text style={{ color: C.faint }}># </Text>
              {cur.text}
            </Text>
            <Animated.View style={{ marginTop: 6, transform: [{ translateX: shake.interpolate({ inputRange: [0, 0.15, 0.35, 0.55, 0.75, 1], outputRange: [0, -14, 11, -7, 3, 0] }) }] }}>
              <Prompt answer={cur.answer} filled={quiz.filled} fs={fs} state={phase === 'right' || phase === 'wrong' ? phase : 'answer'} bad={quiz.bad} still={still} />
            </Animated.View>
            <Branch typed={quiz.prefix} choices={quiz.choices} fs={fs} onPick={quiz.pick} disabled={phase !== 'answer'} hit={quiz.hit} vs={keys} />
          </View>
        )}
      </View>

      {/* 始まり：ホームから広がってきたシアンの面が、答えの行へ細く縮んで消える */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: sh,
          backgroundColor: C.acc,
          opacity: intro.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
          transform: [{ translateY: intro.interpolate({ inputRange: [0, 1], outputRange: [0, promptY - sh / 2] }) }, { scaleY: intro.interpolate({ inputRange: [0, 1], outputRange: [1, 0.004] }) }],
        }}
      />
    </View>
  );
}
