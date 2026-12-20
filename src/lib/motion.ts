import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** 端末の「動きを減らす」。オンならどの段でも動きを止める */
export function useReducedMotion() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => alive && setOn(v)).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setOn);
    return () => {
      alive = false;
      sub?.remove();
    };
  }, []);
  return on;
}

/** 経過時間（ミリ秒）。running の間だけ毎フレーム進む。粒を動かす小さな部品の中だけで使う */
export function useClock(running: boolean) {
  const [t, setT] = useState(0);
  const base = useRef(0);
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const start = Date.now() - base.current;
    const tick = () => {
      base.current = Date.now() - start;
      setT(base.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);
  return t;
}

export type Pt = [number, number];

/** 折れ線の長さと、距離 d の位置 */
export function polyline(pts: Pt[]) {
  const seg: { s: number; d: number }[] = [];
  let L = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    seg.push({ s: L, d });
    L += d;
  }
  const at = (dist: number): Pt => {
    for (let i = 0; i < seg.length; i++) {
      const { s, d } = seg[i];
      if (dist <= s + d) {
        const k = d ? (dist - s) / d : 0;
        return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
      }
    }
    return pts[pts.length - 1];
  };
  /** 点 p にいちばん近い道の上の距離 */
  const nearest = (p: Pt) => {
    let best = 0;
    let bd = Infinity;
    for (let d = 0; d <= L; d += 2) {
      const [x, y] = at(d);
      const dd = Math.hypot(x - p[0], y - p[1]);
      if (dd < bd) {
        bd = dd;
        best = d;
      }
    }
    return best;
  };
  return { L, at, nearest };
}

/** 矢じり（三角）の path */
export function arrowHead(x1: number, y1: number, x2: number, y2: number, L = 8, W = 4) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const bx = x2 - L * Math.cos(a);
  const by = y2 - L * Math.sin(a);
  const f = (n: number) => n.toFixed(1);
  return `M${f(x2)} ${f(y2)}L${f(bx + W * Math.sin(a))} ${f(by - W * Math.cos(a))}L${f(bx - W * Math.sin(a))} ${f(by + W * Math.cos(a))}Z`;
}

/** 文字の幅のめやす（全角は1文字ぶん、半角は0.6） */
export const textW = (s: string, fs: number) => [...s].reduce((w, c) => w + (/[\x00-\x7F]/.test(c) ? fs * 0.6 : fs), 0);

/** SVG の中の押せる要素に付ける。Web では role="button" だと <button> になって描かれないため、ネイティブだけに付ける */
export const SVG_BUTTON: { accessibilityRole?: 'button' } = Platform.OS === 'web' ? {} : { accessibilityRole: 'button' };
