// 企画書 7章「全体UI（決定）」の値。画面ではここ以外に色や大きさを直接書かない。
import { Platform } from 'react-native';

export const C = {
  bg: '#000000', // 背景
  face: '#111111', // 面（カード）
  lift: '#1C1C1E', // 浮き（押せる行・シート）
  line: '#2C2C2E', // 線
  line2: '#3A3A3C',
  line3: '#48484A',
  ink: '#FFFFFF', // 本文
  sub: '#A1A1A6', // 補足
  dim: '#8E8E93',
  faint: '#636366',
  formal: '#D1D1D6',
  tabBar: '#0A0A0A',
  acc: '#2FD4F0', // システム色（押せる所・今の所だけ）
  accPressed: '#1FB3CC',
  onAcc: '#000000', // システム色の上の文字
  flow: '#E5E5EA', // 道の横の灰色の粒
  bad: '#FF453A', // 問題でまちがえた所だけ
} as const;

// 意味の色（小さな目印だけに使う）
export const KIND = {
  tech: { name: '技術・仕組み', color: '#5B8DEF' },
  proto: { name: 'プロトコル', color: '#9B7BEA' },
} as const;
export type KindId = keyof typeof KIND;

// ①の4つの層の番号印（上ほど明るく、下ほど深い）
export const LAYER_BLUE = ['#9DBBF5', '#5B8DEF', '#2F5DBF', '#1E3A7A'] as const;

// 文字は7段階
export const T = {
  titleL: { fontSize: 28, lineHeight: 36, fontWeight: '700' },
  titleM: { fontSize: 20, lineHeight: 28, fontWeight: '700' },
  headline: { fontSize: 16, lineHeight: 24, fontWeight: '700' },
  body: { fontSize: 15, lineHeight: 24, fontWeight: '400' },
  sub: { fontSize: 13, lineHeight: 20, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  tab: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
} as const;

export const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'Menlo, Consolas, monospace' });

export const TAB_BAR_H = 84;

/** SVG の文字。Web では指定しないと明朝体になる */
export const SVG_FONT = Platform.OS === 'web' ? 'system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif' : undefined;
