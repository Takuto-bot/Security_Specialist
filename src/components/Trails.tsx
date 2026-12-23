// 光の線と、その残像。画面いっぱいの重ね板（押しても下へ抜ける）に描く。
// 線が走るのは「押した物から、行き先へ」の時だけ。光が残っている間だけ毎フレーム描き、消えたら止まる
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Line, Polygon, Polyline, Stop } from 'react-native-svg';
import { type Pt, polyline } from '../lib/motion';
import { C } from '../theme';

/** 残像が消えるまで（ミリ秒） */
const FADE = 380;
/** 残像を刻む長さ（ピクセル） */
const STEP = 8;

export const easeOut = (k: number) => 1 - (1 - k) ** 3;
export const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const linear = (k: number) => k;

type CometOpt = { dur: number; color?: string; width?: number; ease?: (k: number) => number; delay?: number; onEnd?: () => void };
/** 横一本の線。y と左右の端を、0〜1 の進み具合から決める */
type SweepLine = (k: number) => { y: number; x1: number; x2: number };
type SweepOpt = { dur: number; color?: string; ease?: (k: number) => number; delay?: number; onEnd?: () => void };

type Comet = { kind: 'comet'; t0: number; o: Required<Omit<CometOpt, 'onEnd' | 'delay'>> & { onEnd?: () => void }; pts: Pt[]; L: number; at: (d: number) => Pt; passed: number[]; done: boolean };
type Sweep = { kind: 'sweep'; t0: number; o: Required<Omit<SweepOpt, 'onEnd' | 'delay'>> & { onEnd?: () => void }; line: SweepLine; done: boolean; doneAt: number };
type Ring = { kind: 'ring'; t0: number; x: number; y: number; color: string };
type Fx = Comet | Sweep | Ring;

export type TrailsHandle = {
  /** 折れ線に沿って光の頭が走り、通った跡が残像になって消える */
  comet: (pts: Pt[], o: CometOpt) => void;
  /** 横一本の線が動き、通った所に薄い帯が残る */
  sweep: (line: SweepLine, o: SweepOpt) => void;
  /** 着いた所に広がる輪 */
  ring: (x: number, y: number, color?: string, delay?: number) => void;
  clear: () => void;
};

/** still（動きを減らす）なら線は出さず、終わりの合図だけをすぐ返す */
export const Trails = forwardRef<TrailsHandle, { still: boolean }>(function Trails({ still }, ref) {
  const fxs = useRef<Fx[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const raf = useRef(0);
  const [, setTick] = useState(0);

  const loop = useCallback(() => {
    if (raf.current) return;
    const tick = () => {
      const now = Date.now();
      const ends: (() => void)[] = [];
      for (const f of fxs.current) {
        if (f.kind === 'ring' || f.done) continue;
        const k = Math.min(1, (now - f.t0) / f.o.dur);
        if (f.kind === 'comet') {
          // 光の頭が今どこまで来たか。通った刻みに、通った時刻を付ける
          const d = f.L * f.o.ease(k);
          const n = f.passed.length;
          for (let i = 0; i < n; i++) if (!f.passed[i] && (i * f.L) / (n - 1) <= d + 0.01) f.passed[i] = now;
        }
        if (k >= 1) {
          f.done = true;
          if (f.kind === 'sweep') f.doneAt = now;
          if (f.o.onEnd) ends.push(f.o.onEnd);
        }
      }
      fxs.current = fxs.current.filter((f) => {
        if (f.kind === 'ring') return now - f.t0 < 420;
        if (f.kind === 'sweep') return !f.done || now - f.doneAt < FADE;
        return !f.done || now - f.passed[f.passed.length - 1] < FADE;
      });
      setTick((v) => v + 1);
      raf.current = fxs.current.length ? requestAnimationFrame(tick) : 0;
      ends.forEach((fn) => fn());
    };
    raf.current = requestAnimationFrame(tick);
  }, []);

  const later = useCallback((ms: number, fn: () => void) => {
    if (!ms) return fn();
    timers.current.push(setTimeout(fn, ms));
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      comet(pts, { delay = 0, onEnd, ...o }) {
        if (still) return void later(delay, () => onEnd?.());
        later(delay, () => {
          const p = polyline(pts);
          const n = Math.max(2, Math.ceil(p.L / STEP) + 1);
          fxs.current.push({ kind: 'comet', t0: Date.now(), pts, L: p.L, at: p.at, passed: new Array(n).fill(0), done: false, o: { color: C.acc, width: 2.4, ease: easeOut, ...o, onEnd } });
          loop();
        });
      },
      sweep(line, { delay = 0, onEnd, ...o }) {
        if (still) return void later(delay, () => onEnd?.());
        later(delay, () => {
          fxs.current.push({ kind: 'sweep', t0: Date.now(), line, done: false, doneAt: 0, o: { color: C.acc, ease: easeInOut, ...o, onEnd } });
          loop();
        });
      },
      ring(x, y, color = C.acc, delay = 0) {
        if (still) return;
        later(delay, () => {
          fxs.current.push({ kind: 'ring', t0: Date.now(), x, y, color });
          loop();
        });
      },
      clear() {
        timers.current.forEach(clearTimeout);
        timers.current = [];
        fxs.current = [];
        setTick((v) => v + 1);
      },
    }),
    [still, loop, later],
  );

  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      timers.current.forEach(clearTimeout);
    },
    [],
  );

  const now = Date.now();
  const out: React.ReactNode[] = [];
  fxs.current.forEach((f, fi) => {
    if (f.kind === 'ring') {
      const k = Math.min(1, (now - f.t0) / 420);
      out.push(<Circle key={fi} cx={f.x} cy={f.y} r={6 + 28 * easeOut(k)} fill="none" stroke={f.color} strokeWidth={2} opacity={1 - k} />);
      return;
    }
    if (f.kind === 'sweep') {
      const k = f.done ? 1 : Math.min(1, (now - f.t0) / f.o.dur);
      const fade = f.done ? 1 - (now - f.doneAt) / FADE : 1;
      const a = f.line(f.o.ease(k));
      // 少し前の位置との間を薄い帯で埋める（帯が残像になる）
      const b = f.line(f.o.ease(Math.max(0, k - 0.22)));
      const id = `sw${fi}`;
      out.push(
        <Defs key={id + 'd'}>
          <LinearGradient id={id} x1="0" y1={a.y} x2="0" y2={b.y} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={f.o.color} stopOpacity={0.28 * fade} />
            <Stop offset="1" stopColor={f.o.color} stopOpacity={0} />
          </LinearGradient>
        </Defs>,
        <Polygon key={id + 'p'} points={`${a.x1},${a.y} ${a.x2},${a.y} ${b.x2},${b.y} ${b.x1},${b.y}`} fill={`url(#${id})`} />,
        <Line key={id + 'g'} x1={a.x1} y1={a.y} x2={a.x2} y2={a.y} stroke={f.o.color} strokeWidth={8} opacity={0.18 * fade} />,
        <Line key={id + 'l'} x1={a.x1} y1={a.y} x2={a.x2} y2={a.y} stroke={f.o.color} strokeWidth={2} opacity={fade} />,
      );
      return;
    }
    const k = Math.min(1, (now - f.t0) / f.o.dur);
    const d = f.L * f.o.ease(k);
    const n = f.passed.length;
    // 同じ明るさの刻みをまとめて1本の折れ線にする（描く数を減らす）
    let run: Pt[] = [];
    let lvl = -1;
    const flush = () => {
      if (run.length > 1) {
        const op = lvl / 6;
        const pts = run.map((p) => p.join(',')).join(' ');
        out.push(
          <Polyline key={`c${fi}-${out.length}g`} points={pts} fill="none" stroke={f.o.color} strokeWidth={f.o.width * 4} strokeLinecap="round" strokeLinejoin="round" opacity={op * 0.16} />,
          <Polyline key={`c${fi}-${out.length}l`} points={pts} fill="none" stroke={f.o.color} strokeWidth={f.o.width} strokeLinecap="round" strokeLinejoin="round" opacity={op} />,
        );
      }
    };
    for (let i = 0; i < n; i++) {
      const t = f.passed[i];
      const l = t ? Math.max(0, Math.ceil(6 * (1 - (now - t) / FADE))) : 0;
      const p = f.at((i * f.L) / (n - 1));
      if (l !== lvl) {
        if (l && lvl > 0) run.push(p);
        flush();
        run = l ? [p] : [];
        lvl = l;
      } else if (l) run.push(p);
    }
    flush();
    if (!f.done) {
      const [hx, hy] = f.at(d);
      out.push(
        <Circle key={`h${fi}a`} cx={hx} cy={hy} r={f.o.width * 4.5} fill={f.o.color} opacity={0.22} />,
        <Circle key={`h${fi}b`} cx={hx} cy={hy} r={f.o.width * 1.3} fill="#FFFFFF" />,
      );
    }
  });

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {out.length > 0 && (
        <Svg width="100%" height="100%">
          {out}
        </Svg>
      )}
    </View>
  );
});

export { linear };
