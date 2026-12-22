import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BRANCH_H, Branch, COL, LogRow, type LogItem, ND, Prompt, RunHead, TopFade, promptSize, useAnim } from '../../components/Quiz';
import { useReducedMotion } from '../../lib/motion';
import { type Question, type Result, choicesFor, loadWrong, pickQuestions, saveResult } from '../../lib/quiz';
import { C } from '../../theme';

type Phase = 'answer' | 'right' | 'wrong';

// 答える：上に答えた問題の記録が積もり、下に今の問題（コメント）と答えの行。
// 候補は答えの行の › から1段下げてぶら下がり、行のどこを押しても選べる。10問おわったらホームへ戻る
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
  const [hit, setHit] = useState<{ i: number; ok: boolean }>();
  const [log, setLog] = useState<LogItem[]>([]);
  const [ready, setReady] = useState(false);
  const results = useRef<Result[]>([]);
  const busy = useRef(false);

  const intro = useAnim(0);
  const k0 = useAnim(0), k1 = useAnim(0), k2 = useAnim(0), k3 = useAnim(0);
  const keys = [k0, k1, k2, k3];
  const shake = useAnim(0);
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

  // 新しい問題の候補が出てくる
  useEffect(() => {
    if (!ready) return;
    keys.forEach((k) => k.setValue(0));
    shake.setValue(0);
    busy.current = false;
    Animated.stagger(dur(50), keys.map((k) => Animated.timing(k, { toValue: 1, duration: dur(260), easing: Easing.out(Easing.cubic), useNativeDriver: ND }))).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, ready]);

  const cur = qs && idx < qs.length ? qs[idx] : null;

  const next = () => {
    if (!qs || !cur || busy.current) return;
    busy.current = true;
    const ok = phase === 'right';
    setLog((l) => [...l, { q: cur, ok, typed: ok ? undefined : cur.answer.slice(0, pos).join('') + (bad ?? '') }]);
    if (idx + 1 >= qs.length) {
      // 10問おわったら、そのままホームへ
      saveResult(results.current).finally(() => router.dismissTo('/'));
      return;
    }
    setChoices(choicesFor(qs[idx + 1], 0));
    setIdx(idx + 1);
    setPos(0);
    setBad(undefined);
    setHit(undefined);
    setPhase('answer');
  };

  // 答えが出たら少し見せてから次の問題へ（まちがえたときは答えを読む間を長めに）
  useEffect(() => {
    if (phase === 'answer') return;
    const t = setTimeout(next, phase === 'right' ? 900 : 1700);
    return () => clearTimeout(t);
  });

  const pick = (i: number) => {
    const c = choices[i];
    if (!cur || phase !== 'answer' || busy.current) return;
    if (c === cur.answer[pos]) {
      if (pos + 1 === cur.answer.length) {
        results.current.push({ id: cur.id, ok: true });
        setPos(pos + 1);
        setHit({ i, ok: true });
        setPhase('right');
      } else {
        setPos(pos + 1);
        setChoices(choicesFor(cur, pos + 1));
        keys.forEach((k) => k.setValue(0.3));
        Animated.stagger(dur(30), keys.map((k) => Animated.timing(k, { toValue: 1, duration: dur(200), easing: Easing.out(Easing.cubic), useNativeDriver: ND }))).start();
      }
    } else {
      results.current.push({ id: cur.id, ok: false });
      setBad(c);
      setHit({ i, ok: false });
      setPhase('wrong');
      Animated.timing(shake, { toValue: 1, duration: dur(420), useNativeDriver: ND }).start();
    }
  };

  const fs = cur ? promptSize(cur.answer, W) : 44;
  const bottom = inset.bottom + 18;
  // 答えの行の高さの真ん中（始まりの面がここへ縮む）
  const promptY = sh - bottom - BRANCH_H - (fs + 22) / 2;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flex: 1, width: W, alignSelf: 'center', paddingTop: inset.top + 8, paddingBottom: bottom }}>
        {/* 答えた問題の記録。新しいものが下に積もり、古いものは上で薄れて消える */}
        <View style={{ flex: 1, overflow: 'hidden', justifyContent: 'flex-end' }}>
          {log.map((item, i) => (
            <LogRow key={i} item={item} age={log.length - 1 - i} />
          ))}
          <TopFade />
        </View>

        {ready && cur && (
          <View style={{ paddingTop: 20 }}>
            <RunHead still={still} />
            <Text style={{ paddingLeft: COL, paddingRight: 22, marginTop: 8, fontSize: 15, lineHeight: 23, fontWeight: '700', color: C.ink }}>
              <Text style={{ color: C.faint }}># </Text>
              {cur.text}
            </Text>
            <Animated.View style={{ marginTop: 6, transform: [{ translateX: shake.interpolate({ inputRange: [0, 0.15, 0.35, 0.55, 0.75, 1], outputRange: [0, -14, 11, -7, 3, 0] }) }] }}>
              <Prompt answer={cur.answer} filled={pos} fs={fs} state={phase} bad={bad} still={still} />
            </Animated.View>
            <Branch typed={cur.answer.slice(0, phase === 'right' ? pos - 1 : pos).join('')} choices={choices} fs={fs} onPick={pick} disabled={phase !== 'answer'} hit={hit} vs={keys} />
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
