// 第4段 動きタブ（キャンバス Stage4Mot）：やりとりを自動で繰り返し再生する
// 今のステップの線と文字はシステム色、済みは灰色、まだは点線。「今」の矢印は常に1本だけ。
// 操作は「‹ 前」「一時停止（枠だけ）」「次 ›」。「動きを減らす」がオンなら自動再生を止め、前・次で進める。
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SText } from 'react-native-svg';
import type { Motion } from '../data/types';
import { arrowHead, textW, useClock } from '../lib/motion';
import { HText } from './HText';
import { C, T, SVG_FONT } from '../theme';
import { BackIcon, NextIcon, PauseIcon, PlayIcon } from './Icons';

const W = 350;
const STEP_MS = 3000;
const NUM = '①②③④⑤⑥⑦⑧⑨';

type Row = { si: number; a: [number, number, string]; last: boolean };

function Pulse({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  const t = useClock(true);
  const k = Math.min((t % STEP_MS) / (STEP_MS * 0.7), 1);
  if (k >= 1) return null;
  return (
    <G pointerEvents="none">
      <Circle cx={x1 + (x2 - x1) * k} cy={y} r={9} fill={C.acc} opacity={0.25} />
      <Circle cx={x1 + (x2 - x1) * k} cy={y} r={5} fill={C.acc} />
    </G>
  );
}

export function MotionPlayer({ m, width, still, label }: { m: Motion; width: number; still: boolean; label: string }) {
  const N = m.steps.length;
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(still);
  // 「動きを減らす」が切り替わったら、止める・動かすもそれに合わせる
  const [prevStill, setPrevStill] = useState(still);
  if (still !== prevStill) {
    setPrevStill(still);
    setPaused(still);
  }
  useEffect(() => {
    if (paused) return;
    const id = setTimeout(() => setStep((s) => (s + 1) % N), STEP_MS);
    return () => clearTimeout(id);
  }, [paused, step, N]);

  const n = m.actors.length;
  const colW = W / n;
  const bw = Math.min(colW - 8, 104);
  const top = 12, bh = 40, rowH = 40;
  const rows: Row[] = [];
  m.steps.forEach((s, si) => s.a.forEach((a, ai) => rows.push({ si, a, last: ai === s.a.length - 1 })));
  const H = top + bh + 20 + rows.length * rowH + 8;
  const cxs = m.actors.map((_, i) => colW * i + colW / 2);
  let nowRow: { x1: number; x2: number; y: number } | null = null;

  const fw = width - 2;
  return (
    <View style={{ gap: 12 }}>
      <View style={s.fig}>
        <Svg fontFamily={SVG_FONT} width={fw} height={(fw * H) / W} viewBox={`0 0 ${W} ${H}`} accessibilityLabel={`${label}の動き。ステップ${step + 1}：${m.steps[step].say}`}>
          {cxs.map((x, i) => <Line key={'v' + i} x1={x} y1={top + bh} x2={x} y2={H - 6} stroke={C.line2} strokeDasharray="2 4" />)}
          {cxs.map((x, i) => (
            <G key={'a' + i}>
              <Rect x={x - bw / 2} y={top} width={bw} height={bh} rx={10} fill={C.lift} stroke={C.line2} />
              <SText x={x} y={top + bh / 2 + 4.5} fill={C.ink} fontSize={textW(m.actors[i], 12) > bw - 8 ? 10.5 : 12} fontWeight="700" textAnchor="middle">{m.actors[i]}</SText>
            </G>
          ))}
          {rows.map((r, ri) => {
            const y = top + bh + 30 + ri * rowH;
            const [f, t, lab] = r.a;
            const state = r.si < step ? 'done' : r.si === step ? (r.last ? 'now' : 'done') : 'next';
            const x1 = cxs[f] + (t > f ? 4 : -4);
            const x2 = cxs[t] + (t > f ? -4 : 4);
            const col = { done: C.dim, now: C.acc, next: C.line2 }[state];
            const lc = { done: C.sub, now: C.acc, next: C.faint }[state];
            if (state === 'now') nowRow = { x1, x2, y };
            return (
              <G key={ri}>
                <Line x1={x1} y1={y} x2={x2} y2={y} stroke={col} strokeWidth={{ done: 1.5, now: 2.6, next: 1.4 }[state]} strokeDasharray={state === 'next' ? '5 4' : undefined} />
                <Path d={arrowHead(x1, y, x2, y)} fill={col} />
                <HText x={(x1 + x2) / 2} y={y - 9} fill={lc} fontSize={11.5} fontWeight={state === 'now' ? '700' : '400'} textAnchor="middle" halo={C.face} haloWidth={5}>{`${NUM[r.si]} ${lab}`}</HText>
              </G>
            );
          })}
          {!paused && nowRow && <Pulse key={step} {...(nowRow as { x1: number; x2: number; y: number })} />}
        </Svg>
      </View>
      <View style={s.steps}>
        <Text style={[T.sub, { color: C.sub }]}>ステップ {step + 1} / {N}</Text>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {m.steps.map((_, i) => <View key={i} style={[s.bar, { backgroundColor: i < step ? C.dim : i === step ? C.acc : C.line }]} />)}
        </View>
        <View style={{ flex: 1 }} />
        <Text style={[T.caption, { color: C.sub, fontWeight: '400' }]}>{paused ? (still ? '前・次で進める' : '止めている') : '自動で繰り返す'}</Text>
      </View>
      <View style={s.card}>
        <Text style={s.cardHead}>{NUM[step]} 何をしている？</Text>
        <Text style={[T.body, { color: C.ink }]}>{m.steps[step].say}</Text>
      </View>
      <View style={s.ctrl}>
        <Pressable accessibilityRole="button" accessibilityLabel="前のステップ" onPress={() => setStep((x) => (x - 1 + N) % N)} style={s.sq}>
          <BackIcon color={C.ink} size={18} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={paused ? '再生' : '一時停止'} onPress={() => setPaused((p) => !p)} style={({ pressed }) => [s.pause, pressed && { borderColor: C.accPressed }]}>
          {paused ? <PlayIcon color={C.acc} /> : <PauseIcon color={C.acc} />}
          <Text style={s.pauseText}>{paused ? '再生' : '一時停止'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="次のステップ" onPress={() => setStep((x) => (x + 1) % N)} style={s.sq}>
          <NextIcon color={C.ink} size={18} />
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  fig: { backgroundColor: C.face, borderWidth: 1, borderColor: C.line, borderRadius: 16, overflow: 'hidden' },
  steps: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bar: { width: 24, height: 4, borderRadius: 999 },
  card: { backgroundColor: C.face, borderWidth: 1, borderColor: C.line, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 16, gap: 4, minHeight: 76 },
  cardHead: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: C.acc },
  ctrl: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  sq: { width: 44, height: 44, borderRadius: 12, backgroundColor: C.face, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  pause: { flex: 1, height: 44, borderRadius: 12, borderWidth: 1.5, borderColor: C.acc, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  pauseText: { fontSize: 14, fontWeight: '700', color: C.acc },
});
