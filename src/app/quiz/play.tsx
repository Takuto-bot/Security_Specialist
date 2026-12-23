import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BRANCH_H, BRANCH_X, Branch, COL, LogRow, ND, Prompt, PROMPT_X, RAIL, ROW_H, RunHead, STUB_H, TopFade, promptSize, useAnim } from '../../components/Quiz';
import { Trails, easeInOut, linear, type TrailsHandle } from '../../components/Trails';
import { useReducedMotion } from '../../lib/motion';
import { useQuizSession } from '../../lib/quiz';
import { C } from '../../theme';

/** 光が枝を下りきるまで（ミリ秒） */
const GROW_MS = 300;
/** 候補から答えの欄へ光が飛ぶ時間 */
const FLY_MS = 260;
/** 答えの行から記録の点へ光が飛ぶ時間 */
const LOG_MS = 380;

// 答える画面。問題・候補・答え合わせ・記録は useQuizSession が持ち、ここは見た目と動きだけ。
// 上に答えた問題の記録が積もり、下に今の問題（コメント）と答えの行。
// 候補は答えの行の › から1段下げてぶら下がり、行のどこを押しても選べる。10問おわったらホームへ戻る。
// 光の線（Trails）：始まりは上から下りてきた光が › になる。› から枝を下りる光が候補を生やす。
// 選んだ候補から答えの欄へ光が飛ぶ。正解は答えの下を光が走り、記録の点へ飛んで灯る
export default function QuizPlay() {
  const inset = useSafeAreaInsets();
  const { width: sw, height: sh } = useWindowDimensions();
  const W = Math.min(sw, 430);
  const x0 = (sw - W) / 2;
  const still = useReducedMotion();
  const quiz = useQuizSession();
  const { question: cur, phase, event } = quiz;
  const [ready, setReady] = useState(false);
  const [flying, setFlying] = useState<{ i: number; ok: boolean } | null>(null);
  const fx = useRef<TrailsHandle>(null);
  const typedW = useRef(0);
  const logBox = useRef({ y: 0, h: 0 });

  const k0 = useAnim(0), k1 = useAnim(0), k2 = useAnim(0), k3 = useAnim(0);
  const keys = [k0, k1, k2, k3];
  const shake = useAnim(0);
  const dur = (ms: number) => (still ? 0 : ms);

  const fs = cur ? promptSize(cur.answer, W) : 44;
  const bottom = inset.bottom + 18;
  const branchTop = sh - bottom - BRANCH_H;
  // 答えの行の高さの真ん中
  const promptY = branchTop - (fs + 22) / 2;
  const bx = x0 + BRANCH_X;
  const rowY = (i: number) => branchTop + STUB_H + ROW_H * i + ROW_H / 2;
  /** 次の文字が入る所 */
  const slotX = () => x0 + PROMPT_X + typedW.current + fs * 0.3;

  // 始まり：上から横一本の光が下りながら縮んで、答えの行の › になる
  useEffect(() => {
    if (phase === 'loading') return;
    const y0 = inset.top + 76;
    fx.current?.sweep(
      (k) => {
        const hw = (sw / 2) * (1 - k) + 8;
        const cx = sw / 2 + (bx - sw / 2) * k;
        return { y: y0 + (promptY - y0) * k, x1: cx - hw, x2: cx + hw };
      },
      {
        dur: 380,
        onEnd: () => {
          fx.current?.ring(bx, promptY);
          setReady(true);
        },
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase === 'loading']);

  /** › から枝を光が下り、光が通った所から候補が生える */
  const grow = (from: number) => {
    keys.forEach((k) => k.setValue(from));
    fx.current?.comet([[bx, branchTop], [bx, rowY(3)]], { dur: GROW_MS, width: 1.6, ease: linear });
    keys.forEach((k, i) => {
      const at = (GROW_MS * (rowY(i) - branchTop)) / (rowY(3) - branchTop);
      fx.current?.comet([[bx, rowY(i)], [bx + 26, rowY(i)]], { dur: 90, width: 1.6, ease: linear, delay: dur(at - 30) });
      Animated.timing(k, { toValue: 1, delay: dur(at), duration: dur(220), easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start();
    });
  };

  // 仕組みからの合図に合わせて動かす
  useEffect(() => {
    if (!ready) return;
    if (event.kind === 'question') {
      shake.setValue(0);
      grow(0);
    } else if (event.kind === 'step') {
      grow(0.3);
    } else if (event.kind === 'right') {
      // 答えの下を光が走る（文字が全部シアンに変わって、幅が決まってから）
      setTimeout(() => {
        const y = promptY + fs * 0.62;
        fx.current?.comet([[x0 + PROMPT_X, y], [x0 + PROMPT_X + typedW.current, y]], { dur: 320, width: 3, ease: easeInOut });
      }, 30);
    } else if (event.kind === 'wrong') {
      Animated.timing(shake, { toValue: 1, duration: dur(420), useNativeDriver: ND }).start();
    } else if (event.kind === 'finished') {
      router.dismissTo('/');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.seq, ready]);

  // 答えが出たら少し見せてから次の問題へ（まちがえたときは答えを読む間を長めに）。
  // 次へ進む直前に、答えの行から記録の点（新しい記録が積もる所）へ光が飛ぶ
  useEffect(() => {
    if (phase !== 'right' && phase !== 'wrong') return;
    const ok = phase === 'right';
    const wait = ok ? 900 : 1700;
    const fly = setTimeout(() => {
      const rowH = ok ? 70 : 92;
      const y = logBox.current.y + logBox.current.h - rowH + 29;
      const col = ok ? C.acc : C.bad;
      fx.current?.comet([[x0 + COL + 15, promptY], [x0 + RAIL, promptY], [x0 + RAIL, y]], { dur: LOG_MS, color: col, ease: easeInOut, onEnd: () => fx.current?.ring(x0 + RAIL, y, col) });
    }, dur(wait - LOG_MS));
    const t = setTimeout(quiz.advance, wait);
    return () => {
      clearTimeout(fly);
      clearTimeout(t);
    };
  });

  /** 候補を押す：その行から枝をさかのぼって答えの欄へ光が飛び、着いたら答え合わせ */
  const pick = (i: number) => {
    if (!cur || flying || phase !== 'answer') return;
    const ok = quiz.choices[i] === cur.answer[quiz.filled];
    const col = ok ? C.acc : C.bad;
    const sx = slotX();
    setFlying({ i, ok });
    fx.current?.comet([[bx + 36, rowY(i)], [bx, rowY(i)], [bx, promptY], [sx, promptY]], {
      dur: FLY_MS,
      width: 2.6,
      color: col,
      ease: easeInOut,
      onEnd: () => {
        fx.current?.ring(sx, promptY, col);
        setFlying(null);
        quiz.pick(i);
      },
    });
  };

  const onLog = (e: LayoutChangeEvent) => {
    const { y, height } = e.nativeEvent.layout;
    logBox.current = { y, h: height };
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flex: 1, width: W, alignSelf: 'center', paddingTop: inset.top + 8, paddingBottom: bottom }}>
        {/* 答えた問題の記録。新しいものが下に積もり、古いものは上で薄れて消える */}
        <View onLayout={onLog} style={{ flex: 1, overflow: 'hidden', justifyContent: 'flex-end' }}>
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
              <Prompt
                answer={cur.answer}
                filled={quiz.filled}
                fs={fs}
                state={phase === 'right' || phase === 'wrong' ? phase : 'answer'}
                bad={quiz.bad}
                still={still}
                onTypedWidth={(w) => (typedW.current = w)}
              />
            </Animated.View>
            <Branch typed={quiz.prefix} choices={quiz.choices} fs={fs} onPick={pick} disabled={phase !== 'answer' || !!flying} hit={quiz.hit ?? flying ?? undefined} vs={keys} />
          </View>
        )}
      </View>

      <Trails ref={fx} still={still} />
    </View>
  );
}
