// 略語の正解のあと、キーから正式名称がほどけるように打ち出される。
// 1文字ずつ、先の数文字は乱れた記号がちらついてから正しい文字に落ち着く（解読しているように）。
// 略語の文字にあたる単語の頭は白く太く、それ以外はシアン。日本語の名前があれば、その下に薄く出す
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { C, MONO } from '../theme';

export const FORMAL_FS = 13;
/** 等幅13ptの1文字の幅 */
export const FORMAL_CW = 7.83;
export const FORMAL_LH = 20;
/** 1文字を打つ間隔 */
export const FORMAL_CHAR_MS = 22;
const NOISE = '01#$%&*<>/\\|=+ABCDEF';
const SCRAMBLE = 4;

/** 正式名称を、幅に収まるように単語の切れ目で折り返す。返すのは行ごとの [始まりの位置, 文字列] */
export function wrapFormal(en: string, width: number): [number, string][] {
  const max = Math.max(8, Math.floor(width / FORMAL_CW));
  const out: [number, string][] = [];
  let start = 0;
  while (start < en.length) {
    let end = Math.min(en.length, start + max);
    if (end < en.length) {
      const cut = en.lastIndexOf(' ', end);
      if (cut > start) end = cut;
    }
    out.push([start, en.slice(start, end)]);
    start = end;
    while (en[start] === ' ') start++;
  }
  return out;
}

/** 何文字目が何行目のどこにあるか（画面の位置を出すのに使う） */
export function formalPos(lines: [number, string][], i: number) {
  for (let r = lines.length - 1; r >= 0; r--) if (i >= lines[r][0]) return { row: r, col: i - lines[r][0] };
  return { row: 0, col: 0 };
}

export function FormalReveal({ en, ja, heads, x, y, width, delay, still }: { en: string; ja?: string; heads: number[]; x: number; y: number; width: number; delay: number; still: boolean }) {
  const [k, setK] = useState(still ? en.length + SCRAMBLE : -1);
  const [, tick] = useState(0);
  const lines = wrapFormal(en, width);
  const headSet = new Set(heads);

  useEffect(() => {
    if (still) return;
    let n = -1;
    let iv: ReturnType<typeof setInterval> | undefined;
    const t = setTimeout(() => {
      iv = setInterval(() => {
        n += 1;
        setK(n);
        tick((v) => v + 1);
        if (n > en.length + SCRAMBLE && iv) clearInterval(iv);
      }, FORMAL_CHAR_MS);
    }, delay);
    return () => {
      clearTimeout(t);
      if (iv) clearInterval(iv);
    };
  }, [en, delay, still]);

  if (k < 0) return null;
  const rows = lines.map(([s0, str], r) => (
    <Text key={r} style={{ fontFamily: MONO, fontSize: FORMAL_FS, lineHeight: FORMAL_LH, height: FORMAL_LH }} numberOfLines={1}>
      {[...str].map((ch, j) => {
        const i = s0 + j;
        if (i > k) return null;
        if (i > k - SCRAMBLE && ch !== ' ') return <Text key={j} style={{ color: '#1D5560' }}>{NOISE[Math.floor(Math.random() * NOISE.length)]}</Text>;
        const head = headSet.has(i);
        return (
          <Text key={j} style={{ color: head ? C.ink : C.acc, fontWeight: head ? '800' : '400' }}>
            {ch}
          </Text>
        );
      })}
    </Text>
  ));
  const done = k > en.length + SCRAMBLE;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x - 6, top: y - 4, paddingHorizontal: 6, paddingVertical: 4, backgroundColor: 'rgba(0,0,0,0.88)' }} accessibilityLabel={`正式名称 ${en}`}>
      {rows}
      {ja && done && <Text style={{ fontSize: 12, lineHeight: 18, color: C.faint, marginTop: 2 }}>{ja}</Text>}
    </View>
  );
}
