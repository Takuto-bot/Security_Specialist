import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FORMAL_CHAR_MS, FORMAL_CW, FORMAL_LH, FormalReveal, formalPos, wrapFormal } from '../../components/FormalReveal';
import { KeyFx, KeyLabels, KeyStage, type KeyLayout } from '../../components/KeyFx';
import { BRANCH_H, BRANCH_X, Branch, COL, LogRow, ND, PROMPT_X, RAIL, ROW_H, RunHead, STUB_H, TopFade, promptSize, useAnim } from '../../components/Quiz';
import { Trails, easeInOut, linear, type TrailsHandle } from '../../components/Trails';
import { formalOf, initials } from '../../lib/formal';
import { useReducedMotion } from '../../lib/motion';
import { useQuizSession } from '../../lib/quiz';
import { C, MONO } from '../../theme';

/** 光が枝を下りきるまで（ミリ秒） */
const GROW_MS = 200;
/** 答えの行から記録の点へ光が飛ぶ時間 */
const LOG_MS = 380;

// 答える画面。問題・候補・答え合わせ・記録は useQuizSession が持ち、ここは見た目と動きだけ。
// 上に答えた問題の記録が積もり、下に今の問題（コメント）と答えの行。
// 候補は答えの行の › から1段下げてぶら下がり、行のどこを押しても選べる。10問おわったらホームへ戻る。
// 光の線（Trails）：始まりは上から下りてきた光が › になる。› から枝を下りる光が候補を生やす。正解は答えの下を光が走る。
// 答えの欄は立体のキー（KeyFx）：選んだ文字がキーになって飛んできてはまり、正解で一回転、まちがいで砕ける。
// 次へ進む前にキーは光の粒にほどけ、光の線といっしょに記録の点へ飛んで灯る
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
  const keyFx = useState(() => new KeyFx())[0];
  const logBox = useRef({ y: 0, h: 0 });

  const k0 = useAnim(0), k1 = useAnim(0), k2 = useAnim(0), k3 = useAnim(0);
  const keys = [k0, k1, k2, k3];
  const dur = (ms: number) => (still ? 0 : ms);

  const fs = cur ? promptSize(cur.answer, W) : 44;
  const bottom = inset.bottom + 18;
  const branchTop = sh - bottom - BRANCH_H;
  // 答えの行の高さの真ん中
  const promptY = branchTop - (fs + 22) / 2;
  const bx = x0 + BRANCH_X;
  const rowY = (i: number) => branchTop + STUB_H + ROW_H * i + ROW_H / 2;
  // 答えの欄のキー：文字数ぶん同じ幅で並べる（幅は文字の形を明かさない）
  const n = cur?.answer.length ?? 1;
  const kw = Math.min(fs * 1.12, (W - PROMPT_X - 22) / n);
  const layout: KeyLayout = { n, xs: Array.from({ length: n }, (_, i) => x0 + PROMPT_X + kw * i + kw / 2), y: promptY, kw, kh: fs + 14 };
  /** キーの中の文字の大きさ：キーの幅に収める */
  const charSize = (c: string) => Math.min(fs, Math.floor((kw - 10) / emOf(c)));
  // 略語の答えなら、正解のあとキーから正式名称がほどけ出る
  const formal = cur ? formalOf(cur) : null;
  const pairs = cur && formal ? initials(cur.answer, formal.en) : [];
  const flipEnd = n * 60 + 440;
  const fBox = { x: x0 + PROMPT_X, y: promptY + layout.kh / 2 + 16, w: W - PROMPT_X - 18 };
  // 次の文字が入る枠（光って脈打つ）
  const cursor = phase === 'answer' && !flying ? quiz.filled : -1;
  useEffect(() => {
    keyFx.configure(still, cursor);
  }, [keyFx, still, cursor]);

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
      Animated.timing(k, { toValue: 1, delay: dur(at), duration: dur(170), easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start();
    });
  };

  // 仕組みからの合図に合わせて動かす
  useEffect(() => {
    if (!ready) return;
    if (event.kind === 'question') {
      keyFx.setup(layout);
      keyFx.boost(0.8);
      grow(0);
    } else if (event.kind === 'step') {
      // 選んだ道を進んで、次の分かれ道が奥から迫ってくる
      grow(0);
    } else if (event.kind === 'right') {
      // キーが左から一回転し、答えの下を光が走る
      keyFx.right();
      if (formal) {
        // キーの下から、略語の文字にあたる単語の頭へ光の糸が下りる
        const lines = wrapFormal(formal.en, fBox.w);
        pairs.forEach(([ki, ci], j) => {
          const { row, col } = formalPos(lines, ci);
          const tx = fBox.x + col * FORMAL_CW + FORMAL_CW / 2;
          const ty = fBox.y + row * FORMAL_LH + 3;
          fx.current?.comet([[layout.xs[ki], promptY + layout.kh / 2], [layout.xs[ki], ty - 8], [tx, ty]], { dur: 240, width: 1.6, ease: easeInOut, delay: dur(flipEnd + j * 40 + ci * FORMAL_CHAR_MS) });
        });
      } else {
        const y = promptY + layout.kh / 2 + 8;
        fx.current?.comet([[x0 + PROMPT_X, y], [x0 + PROMPT_X + kw * n, y]], { dur: 360, width: 3, ease: easeInOut, delay: dur(n * 60 + 200) });
      }
    } else if (event.kind === 'wrong') {
      keyFx.wrong(quiz.filled);
    } else if (event.kind === 'finished') {
      keyFx.finish();
      setTimeout(() => router.dismissTo('/'), dur(420));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.seq, ready]);

  // 答えが出たら少し見せてから次の問題へ（まちがえたときは答えを読む間を長めに）。
  // 次へ進む直前に、答えの行から記録の点（新しい記録が積もる所）へ光が飛ぶ
  useEffect(() => {
    if (phase !== 'right' && phase !== 'wrong') return;
    const ok = phase === 'right';
    // 正式名称を出すときは、打ち終わって読めるまで待つ
    const wait = !ok ? 1700 : formal ? Math.max(900, dur(flipEnd + formal.en.length * FORMAL_CHAR_MS) + 1300) : 900;
    const fly = setTimeout(() => {
      const rowH = ok ? 70 : 92;
      const y = logBox.current.y + logBox.current.h - rowH + 29;
      const col = ok ? C.acc : C.bad;
      keyFx.dissolve(x0 + RAIL, y);
      fx.current?.comet([[x0 + COL + 15, promptY], [x0 + RAIL, promptY], [x0 + RAIL, y]], { dur: LOG_MS, color: col, ease: easeInOut, onEnd: () => fx.current?.ring(x0 + RAIL, y, col) });
    }, dur(wait - LOG_MS));
    const t = setTimeout(quiz.advance, wait);
    return () => {
      clearTimeout(fly);
      clearTimeout(t);
    };
  });

  /** 候補を押す：その行の文字がキーになって答えの欄へ飛び、はまったら答え合わせ */
  const pick = (i: number) => {
    if (!cur || flying || phase !== 'answer') return;
    const c = quiz.choices[i];
    const ok = c === cur.answer[quiz.filled];
    // 候補の行で、その文字が描かれている所（1段下げ＋書きかけの文字の後ろ）
    const prefix = cur.answer.slice(0, quiz.filled);
    const cs = Math.min(Math.round(fs * 1.2), ROW_H - 8);
    const cx = x0 + BRANCH_X + 36 + prefix.reduce((a, ch) => a + emOf(ch) * fs, 0) + emOf(c) * cs * 0.7;
    setFlying({ i, ok });
    keyFx.pulse(cx, rowY(i), ok);
    // 選んだら、候補の行はみな手前へ過ぎ去り（大きくなって消える）、奥へ進む光の筋が速くなる
    keys.forEach((k, j) => Animated.timing(k, { toValue: 2, delay: dur(j === i ? 70 : 0), duration: dur(200), easing: Easing.in(Easing.quad), useNativeDriver: ND }).start());
    keyFx.boost(1);
    keyFx.shoot(cx, rowY(i), quiz.filled, ok, c, charSize(c), () => {
      setFlying(null);
      quiz.pick(i);
    });
  };

  // 欄のキーに重ねる文字
  const shown = !cur ? [] : phase === 'right' ? cur.answer : phase === 'wrong' ? [...cur.answer.slice(0, quiz.filled), quiz.bad ?? ''] : cur.answer.slice(0, quiz.filled);
  const colors = shown.map((_, i) => (phase === 'right' ? C.acc : phase === 'wrong' && i === shown.length - 1 ? C.bad : C.ink));

  const onLog = (e: LayoutChangeEvent) => {
    const { y, height } = e.nativeEvent.layout;
    logBox.current = { y, h: height };
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyStage fx={keyFx} />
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
            {/* 答えの行：› だけを置き、文字とキーは KeyFx が重ねる */}
            <View
              style={[st.prompt, { marginTop: 6, height: fs + 22 }]}
              accessible
              accessibilityLabel={phase === 'answer' ? `${quiz.filled}文字目まで入力。全部で${n}文字` : `答えは${cur.answer.join('')}`}
            >
              <Text style={[st.mark, { fontSize: fs * 0.66 }]}>›</Text>
            </View>
            <Branch typed={quiz.prefix} choices={quiz.choices} fs={fs} onPick={pick} disabled={phase !== 'answer' || !!flying} hit={quiz.hit ?? flying ?? undefined} vs={keys} />
          </View>
        )}
      </View>

      {cur && formal && phase === 'right' && <FormalReveal key={cur.id} en={formal.en} ja={formal.ja} heads={pairs.map((q) => q[1])} x={fBox.x} y={fBox.y} width={fBox.w} delay={dur(flipEnd)} still={still} />}
      {cur && <KeyLabels fx={keyFx} chars={shown} colors={colors} sizes={shown.map(charSize)} />}
      <Trails ref={fx} still={still} />
    </View>
  );
}

/** 1文字の幅（文字の大きさに対する割合）。promptSize と同じ見積もり */
const emOf = (c: string) => (/[\u0000-\u007f]/.test(c) ? (/[A-Z0-9]/.test(c) ? 0.66 : 0.56) : 0.97);

const st = StyleSheet.create({
  prompt: { flexDirection: 'row', alignItems: 'center', paddingLeft: COL },
  mark: { width: 30, fontFamily: MONO, fontWeight: '800', color: C.acc },
});
