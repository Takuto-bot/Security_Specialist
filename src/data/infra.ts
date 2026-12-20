// ① Network & Systems の4つの層のデータをまとめる。要素の id は4層を通して1つずつ
import { application } from './application';
import { internet } from './internet';
import type { LayerId } from './layers';
import { link } from './link';
import { transport } from './transport';
import type { Element, LayerData } from './types';

export const LAYER_DATA: Record<LayerId, LayerData> = { application, transport, internet, link };

export const ELEMENTS: Record<string, Element> = {};
/** 要素の id → その要素がいる層 */
export const ELEMENT_LAYER: Record<string, LayerId> = {};
for (const [layer, d] of Object.entries(LAYER_DATA) as [LayerId, LayerData][]) {
  for (const e of d.elements) {
    if (ELEMENTS[e.id]) throw new Error(`要素の id が重なっている：${e.id}`);
    ELEMENTS[e.id] = e;
    ELEMENT_LAYER[e.id] = layer;
  }
}

/** 第4段の2つめのタブの名前。決定は「関係・動き」。動きのない要素は形の名前を出す */
export const secondTab = (e: Element) => (e.motion ? '動き' : e.structure ? '構造' : '比較');

export const labelOf = (id: string) => ELEMENTS[id]?.label ?? id;
