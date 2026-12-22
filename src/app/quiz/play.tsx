import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BigWord, EASE, Keys, ND, QuizHead, useAnim } from '../../components/Quiz';
import { useReducedMotion } from '../../lib/motion';
import { type Question, type Result, choicesFor, loadWrong, pickQuestions, saveResult } from '../../lib/quiz';
import { C } from '../../theme';

type Phase = 'answer' | 'right' | 'wrong';
type Done = { filled: number; phase: Phase; bad?: string };
const PEEK = 110; // 今の問題の上に見せておく、1つ前の問題の高さ

// 答える：エディタで改行していくように、答えた問題はその場に残し、次の問題を下へ書き足す。
// 画面は新しい問題を追いかけて下へ流れる。10問おわったらホームへ戻る
export default function QuizPlay() {
  const inset = useSafeAreaInsets();
  const { width: sw, height: sh } = useWindowDimensions();
  const W = Math.min(sw, 430);
  const still = useReducedMotion();
  const [qs, setQs] = useState<Question[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [pos, setPos] = useState(0);
  const [choices, setChoices] = useState<string[]>([]);
  const [phase, setPhase] = useState<Phase>('answer');
  const [bad, setBad] = useState<string>();
  const [done, setDone] = useState<Done[]>([]);
  const [ready, setReady] = useState(false);
  const results = useRef<Result[]>([]);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const viewH = useRef(sh);
  const busy = useRef(false);

  const intro = useAnim(0);
  const k0 = useAnim(0), k1 = useAnim(0), k2 = useAnim(0), k3 = useAnim(0);
  const keys = [k0, k1, k2, k3];
  const shake = useAnim(0);
  const bump = useAnim(0);
  const dur = (ms: number) => (still ? 0 : ms);

  useEffect(() => {
    loadWrong().then((wrong) => {
      const list = pickQuestions(wrong);
      results.current = [];
      setQs(list);
      setChoices(choicesFor(list[0], 0));
      Animated.timing(intro, { toValue: 1, duration: dur(720), easing: Easing.inOut(Easing.cubic), useNativeDriver: ND }).start(() => setReady(true));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 新しい問題の候補が浮かんでくる
  useEffect(() => {
    if (!ready) return;
    keys.forEach((k) => k.setValue(0));
    shake.setValue(0);
    bump.setValue(0);
    busy.current = false;
    Animated.stagger(dur(60), keys.map((k) => Animated.spring(k, { toValue: 1, friction: 7, tension: 120, delay: dur(260), useNativeDriver: ND }))).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, ready]);

  const finished = qs !== null && idx >= qs.length;

  /**
   * 今の問題が見えるところまで流す。上には1つ前の問題の答えが少し見えるように残す。
   * 位置は上の塊の高さの合計で出す（前の問題は候補が消えて縮むので、そのたびに出し直す）
   */
  const heights = useRef<number[]>([]);
  const follow = () => {
    const y = heights.current.slice(0, idx).reduce((a, h) => a + (h ?? 0), 0);
    const h = heights.current[idx] ?? 0;
    const room = viewH.current;
    const to = h > room - 40 - PEEK ? y + h - room + 40 : y - PEEK;
    scroll.current?.scrollTo({ y: Math.max(0, to), animated: !still });
  };
  const measured = (i: number) => (e: LayoutChangeEvent) => {
    heights.current[i] = e.nativeEvent.layout.height;
    if (i <= idx) follow();
  };

  const next = () => {
    if (!qs || busy.current) return;
    busy.current = true;
    setDone((d) => [...d, { filled: pos, phase, bad }]);
    if (idx + 1 >= qs.length) {
      // 10問おわったら、そのままホームへ
      saveResult(results.current).finally(() => router.dismissTo('/'));
      return;
    }
    setChoices(choicesFor(qs[idx + 1], 0));
    setIdx(idx + 1);
    setPos(0);
    setBad(undefined);
    setPhase('answer');
  };

  // 答えが出たら少し見せてから次の行へ（まちがえたときは答えを読む間を長めに）
  useEffect(() => {
    if (phase === 'answer') return;
    const t = setTimeout(next, phase === 'right' ? 900 : 1700);
    return () => clearTimeout(t);
  });

  const cur = qs && !finished ? qs[idx] : null;
  const pick = (c: string) => {
    if (!cur || phase !== 'answer' || busy.current) return;
    if (c === cur.answer[pos]) {
      if (pos + 1 === cur.answer.length) {
        results.current.push({ id: cur.id, ok: true });
        setPos(pos + 1);
        setPhase('right');
        Animated.sequence([Animated.timing(bump, { toValue: 1, duration: dur(150), useNativeDriver: ND }), Animated.spring(bump, { toValue: 0, friction: 4, useNativeDriver: ND })]).start();
        keys.forEach((k) => Animated.timing(k, { toValue: 0, duration: dur(220), useNativeDriver: ND }).start());
      } else {
        setPos(pos + 1);
        setChoices(choicesFor(cur, pos + 1));
        keys.forEach((k) => k.setValue(0.35));
        Animated.stagger(dur(35), keys.map((k) => Animated.spring(k, { toValue: 1, friction: 7, tension: 160, useNativeDriver: ND }))).start();
      }
    } else {
      results.current.push({ id: cur.id, ok: false });
      setBad(c);
      setPhase('wrong');
      keys.forEach((k) => Animated.timing(k, { toValue: 0, duration: dur(220), useNativeDriver: ND }).start());
      Animated.timing(shake, { toValue: 1, duration: dur(420), useNativeDriver: ND }).start();
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: inset.top }}>
      <QuizHead onClose={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <ScrollView ref={scroll} onLayout={(e) => (viewH.current = e.nativeEvent.layout.height)} contentContainerStyle={{ width: W, alignSelf: 'center', paddingBottom: sh * 0.7 }} showsVerticalScrollIndicator={false}>
        {ready &&
          qs!.slice(0, idx + 1).map((item, i) => {
            const active = i === idx;
            const d = active ? { filled: pos, phase, bad } : done[i];
            return (
              <Entry key={i} n={i + 1} item={item} d={d} active={active} still={still} width={W} onLayout={measured(i)}>
                {active && (
                  <Animated.View style={{ transform: [{ translateX: shake.interpolate({ inputRange: [0, 0.15, 0.35, 0.55, 0.75, 1], outputRange: [0, -16, 13, -8, 4, 0] }) }, { scale: bump.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }}>
                    <BigWord chars={item.answer} filled={pos} width={W} state={phase} qkey={i} still={still} caret={phase === 'answer'} />
                  </Animated.View>
                )}
                {active && (
                  <View style={{ marginTop: 26 }}>
                    <Keys choices={choices} onPick={pick} disabled={phase !== 'answer'} vs={keys} bad={bad} />
                  </View>
                )}
              </Entry>
            );
          })}
      </ScrollView>

      {/* 始まり：ホームから広がってきたシアンの面が、最初の答えの行へ細く縮んで消える */}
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
          transform: [{ translateY: intro.interpolate({ inputRange: [0, 1], outputRange: [0, inset.top + 210 - sh / 2] }) }, { scaleY: intro.interpolate({ inputRange: [0, 1], outputRange: [1, 0.004] }) }],
        }}
      />
    </View>
  );
}

/** 1問ぶんの行。書き足されるときは下から入り、次の行が来ると暗くなって残る */
function Entry({ n, item, d, active, still, width, onLayout, children }: { n: number; item: Question; d: Done; active: boolean; still: boolean; width: number; onLayout?: (e: LayoutChangeEvent) => void; children: React.ReactNode }) {
  const enter = useAnim(still ? 1 : 0);
  const dim = useAnim(1);
  useEffect(() => {
    if (!still) Animated.timing(enter, { toValue: 1, duration: 520, easing: EASE, useNativeDriver: ND }).start();
  }, [enter, still]);
  useEffect(() => {
    Animated.timing(dim, { toValue: active ? 1 : 0.42, duration: still ? 0 : 420, useNativeDriver: ND }).start();
  }, [active, dim, still]);
  return (
    <Animated.View onLayout={onLayout} style={{ paddingTop: 30, paddingBottom: 18, backgroundColor: active ? C.lineHi : 'transparent', opacity: Animated.multiply(enter, dim), transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [36, 0] }) }] }}>
      <Text style={{ paddingHorizontal: 24, fontSize: 22, lineHeight: 34, fontWeight: '700', color: C.ink }}>{item.text}</Text>
      <View style={{ marginTop: 14 }}>
        {active ? children : <BigWord chars={item.answer} filled={d.filled} width={width} state={d.phase} qkey={n - 1} still />}
      </View>
    </Animated.View>
  );
}
