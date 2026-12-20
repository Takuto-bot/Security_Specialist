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

/** 動き：[送る側, 受ける側, 矢印の名前]。actors の番号で指す */
export type Arrow = [number, number, string];
export type Motion = { actors: string[]; steps: { a: Arrow[]; say: string }[] };

export type StructurePart = { t: string; name: string; say: string };
export type Structure =
  | { kind: 'fqdn'; parts: StructurePart[]; foot: string }
  | { kind: 'fields'; modes: Record<string, { name: string; v: string; say: string }[]> };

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
  motion?: Motion;
  structure?: Structure;
  compare?: Compare;
};

/** 層の外の要素（つながりとしてだけ出す） */
export type Outside = { label: string; where: string; say: string };

/* ---------- 第2段のマップ（幅350の座標。高さは層ごと） ---------- */
export type MapNode = { x: number; y: number; w: number; h: number; out?: boolean; pill?: boolean; key?: boolean; lines?: string[]; fs?: number; cap?: string };
/** a は文字の寄せ方。dash は似た仕組み・橋渡しの点線、noHead は矢印の先を付けない */
export type MapEdge = {
  id: string; from: string; to: string; p: [[number, number], [number, number]]; lab: string; lx: number; ly: number;
  a: 'start' | 'middle' | 'end'; side?: boolean; cap?: string; dash?: boolean; noHead?: boolean;
};
/** 横に付ける要素のまとまり。members が空なら「中継なし」のような空の枠 */
export type MapRange = { id: string; x: number; y: number; w: number; h: number; label: string; members: string[] };
/** 光る荷物の道。via は道の上にある要素（荷物が近づくと光る） */
export type Road = { pts: [number, number][]; via: string[] };
export type MapNote = { x: number; y: number; t: string; a?: 'start' | 'middle' | 'end'; near?: string };

export type LayerMap = {
  h: number;
  /** 上の帯・下の帯の文字 */
  top: string;
  bottom: string;
  /** 帯の文字の寄せ方。道が左寄りの層は右に寄せる */
  bandAlign?: 'start' | 'end';
  aria: string;
  nodes: Record<string, MapNode>;
  ranges: MapRange[];
  edges: MapEdge[];
  roads: Road[];
  notes?: MapNote[];
};

export type LayerData = { elements: Element[]; outside: Record<string, Outside>; map: LayerMap };
