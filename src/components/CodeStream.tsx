// ホームの背景：用語のコードが1文字ずつ打ち込まれ、行が埋まると上へ送られていく。古い行ほど暗くなって消える
import { memo, useEffect, useRef, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import { EASE, ND, useAnim } from './Quiz';
import { type Line, type TokKind, lineText } from '../lib/stream';
import { C, MONO } from '../theme';

const LH = 22;
const KEEP = 40;
const CHAR_MS = 32;
const PAUSE_MS = 260;
const COLOR: Record<TokKind, string> = { kw: C.acc, id: C.formal, str: C.sub, op: C.faint, cm: C.line3, term: C.ink };

function Toks({ line, upto = Infinity }: { line: Line; upto?: number }) {
  const starts = line.map((_, i) => line.slice(0, i).reduce((a, t) => a + t.t.length, 0));
  return (
    <>
      {line.map((tok, i) =>
        starts[i] < upto ? (
          <Text key={i} style={{ color: COLOR[tok.k] }}>
            {tok.t.slice(0, upto - starts[i])}
          </Text>
        ) : null,
      )}
    </>
  );
}

type Row = { id: number; line: Line };

/** 打ち終わった行。行が増えたときだけ描き直す */
const Done = memo(function Done({ rows }: { rows: Row[] }) {
  return (
    <>
      {rows.map((r, i) => {
        const age = rows.length - i; // 1 がいちばん新しい
        return (
          <Text key={r.id} numberOfLines={1} ellipsizeMode="clip" style={[st.line, { opacity: Math.max(0.04, 0.6 - age * 0.014) }]}>
            {r.line.length ? <Toks line={r.line} /> : ' '}
          </Text>
        );
      })}
    </>
  );
});

/** gen は行を1つずつ返す流れ。動きを減らす設定なら、打ち終わった画面を1枚だけ出す。onLine は1行打ち終わるたびに呼ぶ */
export function CodeStream({ gen, running, still, onLine }: { gen: () => Line; running: boolean; still: boolean; onLine?: (line: Line) => void }) {
  const lineDone = useRef(onLine);
  useEffect(() => {
    lineDone.current = onLine;
  });
  const [seq] = useState(() => ({ n: 0 }));
  const [done, setDone] = useState<Row[]>(() => Array.from({ length: KEEP }, () => ({ id: seq.n++, line: gen() })));
  const [cur, setCur] = useState<Line>(() => gen());
  const [k, setK] = useState(0);
  const shift = useAnim(0);
  const blink = useAnim(1);

  useEffect(() => {
    if (!running || still) return;
    let line = cur;
    let n = k;
    let wait = 0;
    const t = setInterval(() => {
      if (wait > 0) {
        wait -= CHAR_MS;
        return;
      }
      if (n < lineText(line).length) {
        n += 1;
        setK(n);
        return;
      }
      // 行が埋まった：上へ送って次の行へ
      const row = { id: seq.n++, line };
      lineDone.current?.(line);
      setDone((d) => [...d.slice(-(KEEP - 1)), row]);
      line = gen();
      n = 0;
      setCur(line);
      setK(0);
      shift.setValue(LH);
      Animated.timing(shift, { toValue: 0, duration: 220, easing: EASE, useNativeDriver: ND }).start();
      wait = line.length === 0 ? PAUSE_MS / 2 : PAUSE_MS;
    }, CHAR_MS);
    const loop = Animated.loop(Animated.sequence([Animated.timing(blink, { toValue: 0, duration: 0, delay: 520, useNativeDriver: ND }), Animated.timing(blink, { toValue: 1, duration: 0, delay: 520, useNativeDriver: ND })]));
    loop.start();
    return () => {
      clearInterval(t);
      loop.stop();
    };
    // 動かすかどうかが変わったときだけ（打っている途中の行は中で持つ）
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, still]);

  return (
    <View pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants" style={st.wrap}>
      <Animated.View style={{ transform: [{ translateY: shift }] }}>
        <Done rows={done} />
        {!still && (
          <View style={{ flexDirection: 'row', alignItems: 'center', height: LH }}>
            <Text numberOfLines={1} ellipsizeMode="clip" style={[st.line, { opacity: 0.95, flexShrink: 1 }]}>
              <Toks line={cur} upto={k} />
            </Text>
            <Animated.View style={{ width: 8, height: 16, marginLeft: 1, backgroundColor: C.acc, opacity: blink }} />
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const st = {
  wrap: { flex: 1, justifyContent: 'flex-end' as const, overflow: 'hidden' as const, paddingHorizontal: 24 },
  line: { fontFamily: MONO, fontSize: 13, lineHeight: LH, height: LH, color: C.ink },
};
