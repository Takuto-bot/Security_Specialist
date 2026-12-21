import type { KindId } from '../theme';

/** 比較表。d が true の行は「違いが大きい所」 */
export type CompareRow = { c: string[]; d?: boolean };
export type Compare = { cols: string[]; rows: CompareRow[] };

/** 別の層・別の分野にある移り先。to はその要素の id（画面があるときだけ移れる） */
export type External = { layer: string; label: string; to?: string };
export type UsedIn = { label: string; to?: string };

/**
 * 関係マップの中の要素。押したときの動きは type で決まる（情報設計図 1.4）
 * move：中心が入れ替わる / leaf：シートに一言 / term：シートに意味と「ほかに使われている所」
 * cmp：シートに比較表 / crypto：②へ / ext：別の層へ
 */
export type Link =
  | { type: 'move'; to: string; verb: string }
  | { type: 'leaf'; label: string; verb: string; say: string; ex?: string }
  | { type: 'term'; label: string; verb: string; say: string; ex?: string; used: UsedIn[] }
  | { type: 'cmp'; label?: string; to?: string; verb: string; cmp: Compare; go?: External }
  | { type: 'crypto'; label: string; verb: string; say: string }
  | { type: 'ext'; label: string; verb: string; go: External };

export type Element = {
  id: string;
  label: string;
  kind: KindId;
  group: string;
  formal?: [string, string];
  say: string;
  /** 第3段のシートに出す関係の1行 [元, 動詞, 先] */
  rel: [string, string, string];
  links: Link[];
};
