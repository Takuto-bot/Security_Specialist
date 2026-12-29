// 問題の画面の部品（画面案 J-3 / L-2）。囲みも面も使わず、コードの記録・コメント・入力の行と、
// › から1段下げてぶら下がる候補の行だけで組む
import { useEffect, useId, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import type { LogItem } from '../lib/quiz';
import { C, MONO } from '../theme';

export const ND = Platform.OS !== 'web';
/** 画面の間ずっと同じ Animated.Value を使う */
export const useAnim = (v = 0) => useState(() => new Animated.Value(v))[0];
export const EASE = Easing.out(Easing.cubic);

/** 左の列（記録の点）と、文字の列の始まり */
export const RAIL = 30;
export const COL = 54;
/** › の箱の幅と、候補の枝が下りる位置（› の真下） */
const PROMPT_W = 30;
/** 答えの行で、入れた文字が始まる位置（› の右） */
export const PROMPT_X = COL + PROMPT_W;
export const BRANCH_X = COL + PROMPT_W / 2;
export const ROW_H = 64;
export const STUB_H = 14;
export const BRANCH_H = STUB_H + ROW_H * 4;

const PASS_OLD = '#3D8794';
const GUIDE = '#2C3A40';
const GHOST = '#2C2C2E';
const GHOST_ON = '#1D5560';

/** 1文字の幅（文字の大きさに対する割合）の見積もり */
export const emOf = (c: string) => (/[\u0000-\u007f]/.test(c) ? (/[A-Z0-9]/.test(c) ? 0.66 : 0.56) : 0.97);

/** 答えの行の文字の大きさ。答えが長いほど小さくして、候補の行（1段下げ＋Enter）にも全部が収まるようにする */
export function promptSize(answer: string[], width: number) {
  const em = answer.reduce((a, c) => a + emOf(c), 0) + 0.25;
  return Math.max(22, Math.min(44, Math.floor((width - BRANCH_X - 36 - 24 - 22 - 12) / em)));
}

/* ---------- 記録 ---------- */
/** 答えた1問。PASS / FAIL と答え、その下に問題文のコメント（まちがえたときは差分） */
export function LogRow({ item, age }: { item: LogItem; age: number }) {
  const fresh = age === 0 && item.ok;
  const op = [1, 0.72, 0.55, 0.42, 0.32, 0.24][age] ?? 0.18;
  return (
    <View style={[s.log, { opacity: op }]}>
      <View style={s.logHead}>
        <View style={s.railBox}>{item.ok ? <View style={[s.dot, { backgroundColor: fresh ? C.acc : PASS_OLD }]} /> : <View style={s.ring} />}</View>
        <Text style={[s.label, { color: item.ok ? (fresh ? C.acc : PASS_OLD) : C.bad }]}>{item.ok ? 'PASS' : 'FAIL'}</Text>
        <Text style={[s.logWord, { color: fresh ? C.acc : C.ink }]} numberOfLines={1}>
          {item.q.answer.join('')}
        </Text>
      </View>
      {item.ok ? (
        <Text style={s.logNote} numberOfLines={1}>
          # {item.q.text}
        </Text>
      ) : (
        <View style={{ paddingLeft: COL, marginTop: 4 }}>
          <Text style={[s.diff, { color: '#FF8A82' }]}>- {item.typed}</Text>
          <Text style={[s.diff, { color: C.acc }]}>+ {item.q.answer.join('')}</Text>
        </View>
      )}
    </View>
  );
}

/** 記録の上の端を黒へ溶かす */
export function TopFade({ height = 40 }: { height?: number }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height }}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="tf" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={C.bg} stopOpacity={1} />
            <Stop offset="1" stopColor={C.bg} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#tf)" />
      </Svg>
    </View>
  );
}

/* ---------- 今の問題 ---------- */
const SPIN = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏';
function Spinner({ still }: { still: boolean }) {
  const [f, setF] = useState(0);
  useEffect(() => {
    if (still) return;
    const t = setInterval(() => setF((v) => (v + 1) % SPIN.length), 90);
    return () => clearInterval(t);
  }, [still]);
  return <Text style={[s.label, { color: C.acc, marginLeft: 0 }]}>{SPIN[still ? 2 : f]}</Text>;
}

/** 今の問題の頭：光る輪と RUNS */
export function RunHead({ still }: { still: boolean }) {
  return (
    <View style={s.logHead}>
      <View style={s.railBox}>
        <View style={s.glow}>
          <View style={s.now} />
        </View>
      </View>
      <Text style={[s.label, { color: C.acc, marginRight: 4 }]}>RUNS</Text>
      <Spinner still={still} />
    </View>
  );
}

/** 点滅する四角いカーソル */
function Caret({ size, still }: { size: number; still: boolean }) {
  const blink = useAnim(1);
  useEffect(() => {
    if (still) return blink.setValue(1);
    const loop = Animated.loop(Animated.sequence([Animated.timing(blink, { toValue: 0.2, duration: 520, useNativeDriver: ND }), Animated.timing(blink, { toValue: 1, duration: 520, useNativeDriver: ND })]));
    loop.start();
    return () => loop.stop();
  }, [still, blink]);
  return <Animated.View style={{ width: Math.round(size * 0.5), height: Math.round(size * 1.04), marginLeft: 4, backgroundColor: C.acc, opacity: blink }} />;
}

/**
 * 答えの行：› の後に入れた文字、カーソル、残りの下線（下線はみな同じ幅で、文字の形を明かさない）。
 * 正解なら全部シアン、まちがえたら選んだ文字を赤で出す
 */
export function Prompt({ answer, filled, fs, state, bad, still, onTypedWidth }: { answer: string[]; filled: number; fs: number; state: 'answer' | 'right' | 'wrong'; bad?: string; still: boolean; onTypedWidth?: (w: number) => void }) {
  const typed = answer.slice(0, filled).join('');
  const left = answer.length - filled - (state === 'wrong' ? 1 : 0);
  return (
    <View style={[s.prompt, { height: fs + 22 }]} accessibilityLabel={state === 'answer' ? `${filled}文字目まで入力。全部で${answer.length}文字` : `答えは${answer.join('')}`}>
      <Text style={[s.mark, { fontSize: fs * 0.66 }]}>›</Text>
      <Text onLayout={(e) => onTypedWidth?.(e.nativeEvent.layout.width)} style={[s.typed, { fontSize: fs, lineHeight: fs + 10, color: state === 'right' ? C.acc : C.ink }]}>
        {state === 'right' ? answer.join('') : typed}
        {state === 'wrong' && <Text style={{ color: C.bad }}>{bad}</Text>}
      </Text>
      {state === 'answer' && <Caret size={fs} still={still} />}
      {state !== 'right' && left - (state === 'answer' ? 1 : 0) > 0 && <Text style={[s.rest, { fontSize: fs * 0.62 }]}>{'_'.repeat(left - (state === 'answer' ? 1 : 0))}</Text>}
    </View>
  );
}

/* ---------- 候補 ---------- */
/** Enter の記号（ホームの「はじめる」と同じ形）。行のどこを押しても選べることを示す */
export function EnterMark({ color, size = 22, width = 2.4 }: { color: string; size?: number; width?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="square">
      <Path d="M20 4v9H5" />
      <Path d="M9 8.5L4.5 13 9 17.5" />
    </Svg>
  );
}

/** 押している候補の文字の色：上から白→シアン→青（まちがいは淡い赤→赤→濃い赤） */
const GRAD_OK = ['#FFFFFF', '#2FD4F0', '#2F6BF0'];
const GRAD_BAD = ['#FFD6D2', '#FF453A', '#A3201A'];

/** 色のグラデーションで描く1文字 */
function GradChar({ c, size, colors }: { c: string; size: number; colors: string[] }) {
  const id = 'g' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const w = Math.ceil(emOf(c) * size) + 6;
  const h = size + 10;
  return (
    <Svg width={w} height={h}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0.35" y2="1">
          <Stop offset="0.05" stopColor={colors[0]} />
          <Stop offset="0.5" stopColor={colors[1]} />
          <Stop offset="1" stopColor={colors[2]} />
        </LinearGradient>
      </Defs>
      <SvgText x={0} y={5 + size * 0.86} fontSize={size} fontWeight="900" fill={`url(#${id})`}>
        {c}
      </SvgText>
    </Svg>
  );
}

/** 候補の文字。ほかの文字より大きく、押している間はさらにぐっと大きくなって、色がグラデーションになる */
function Cand({ c, size, on, bad, color }: { c: string; size: number; on: boolean; bad: boolean; color: string }) {
  const pop = useAnim(1);
  useEffect(() => {
    Animated.spring(pop, { toValue: on ? 1.42 : 1, speed: 40, bounciness: 14, useNativeDriver: ND }).start();
  }, [on, pop]);
  return (
    <Animated.View style={{ transform: [{ scale: pop }], transformOrigin: 'left center' }}>
      {on ? <GradChar c={c} size={size} colors={bad ? GRAD_BAD : GRAD_OK} /> : <Text style={[s.typed, { fontSize: size, lineHeight: size + 10, color }]}>{c}</Text>}
    </Animated.View>
  );
}

/**
 * 次の1文字の候補。答えの行の › から線が下り、書きかけの行が1段下げてぶら下がる（コードの入れ子の形）。
 * 1行がまるごと押せる。押している行と、› からその行までの道がシアンに光る。
 * hit は答えが出た後の印（正解はシアン、まちがいは赤）。v は1行ずつの出入り：0 は遠く（小さい）、1 で定位置、2 は手前へ過ぎ去る（大きく消える）
 */
export function Branch({ typed, choices, fs, onPick, disabled, hit, vs }: { typed: string; choices: string[]; fs: number; onPick: (i: number) => void; disabled: boolean; hit?: { i: number; ok: boolean }; vs: Animated.Value[] }) {
  const [held, setHeld] = useState(-1);
  const on = hit ? hit.i : disabled ? -1 : held;
  const tint = hit && !hit.ok ? C.bad : C.acc;
  const line = (lit: boolean) => (lit ? tint : GUIDE);
  return (
    <View style={{ height: BRANCH_H }}>
      <View style={{ height: STUB_H }}>
        <View style={[s.vline, { top: 0, height: STUB_H, backgroundColor: line(on >= 0) }]} />
      </View>
      {choices.map((c, i) => {
        const me = i === on;
        const last = i === choices.length - 1;
        const v = vs[i];
        return (
          <Pressable
            key={i}
            onPress={() => onPick(i)}
            onPressIn={() => setHeld(i)}
            onPressOut={() => setHeld(-1)}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={c}
            style={s.row}
          >
            <View style={[s.vline, { top: 0, height: ROW_H / 2 + 1, backgroundColor: line(i <= on) }]} />
            {!last && <View style={[s.vline, { top: ROW_H / 2, height: ROW_H / 2, backgroundColor: line(i < on) }]} />}
            <View style={[s.hline, { backgroundColor: line(me) }]} />
            <Animated.View
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                opacity: v.interpolate({ inputRange: [0, 0.4, 1, 1.5, 2], outputRange: [0, 0.7, 1, 0.5, 0] }),
                transform: [{ translateX: v.interpolate({ inputRange: [0, 1, 2], outputRange: [40, 0, -24] }) }, { scale: v.interpolate({ inputRange: [0, 1, 2], outputRange: [0.5, 1, 1.7] }) }],
                transformOrigin: 'left center',
              }}
            >
              {typed ? (
                <Text style={[s.typed, { fontSize: fs, lineHeight: fs + 10, color: me ? GHOST_ON : GHOST }]} numberOfLines={1}>
                  {typed}
                </Text>
              ) : null}
              <Cand c={c} size={Math.min(Math.round(fs * 1.2), ROW_H - 8)} on={me} bad={!!hit && !hit.ok} color={disabled ? C.line3 : C.ink} />
              <View style={{ flex: 1 }} />
              <EnterMark color={me ? tint : C.line2} />
            </Animated.View>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  log: { paddingTop: 14, paddingBottom: 6, paddingRight: 22 },
  logHead: { flexDirection: 'row', alignItems: 'center', minHeight: 30 },
  railBox: { position: 'absolute', left: RAIL - 15, width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 9, height: 9, borderRadius: 5 },
  ring: { width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: C.bad },
  glow: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(47,212,240,0.14)', alignItems: 'center', justifyContent: 'center' },
  now: { width: 20, height: 20, borderRadius: 10, borderWidth: 2.5, borderColor: C.acc },
  label: { fontFamily: MONO, fontSize: 11, lineHeight: 16, fontWeight: '800', letterSpacing: 1, marginLeft: COL, marginRight: 12 },
  logWord: { flex: 1, fontSize: 21, lineHeight: 28, fontWeight: '900' },
  logNote: { paddingLeft: COL, marginTop: 2, fontSize: 12, lineHeight: 18, color: C.faint },
  diff: { fontFamily: MONO, fontSize: 13, lineHeight: 19 },
  prompt: { flexDirection: 'row', alignItems: 'center', paddingLeft: COL, paddingRight: 20 },
  mark: { width: PROMPT_W, fontFamily: MONO, fontWeight: '800', color: C.acc },
  typed: { fontWeight: '900', letterSpacing: -1 },
  rest: { fontFamily: MONO, color: C.line2, marginLeft: 6, letterSpacing: 2 },
  row: { height: ROW_H, flexDirection: 'row', alignItems: 'center', paddingLeft: BRANCH_X + 36, paddingRight: 24 },
  vline: { position: 'absolute', left: BRANCH_X - 1, width: 2 },
  hline: { position: 'absolute', left: BRANCH_X - 1, top: ROW_H / 2 - 1, width: 26, height: 2 },
});
