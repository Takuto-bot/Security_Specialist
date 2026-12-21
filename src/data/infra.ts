// ① Network & Systems の4つの層の用語をまとめる。要素の id は4層を通して1つずつ
import { application } from './application';
import { internet } from './internet';
import type { LayerId } from './layers';
import { link } from './link';
import { transport } from './transport';
import type { Element } from './types';

const BY_LAYER: Record<LayerId, Element[]> = { application, transport, internet, link };

export const ELEMENTS: Record<string, Element> = {};
/** 要素の id → その要素がいる層 */
export const ELEMENT_LAYER: Record<string, LayerId> = {};
for (const [layer, list] of Object.entries(BY_LAYER) as [LayerId, Element[]][]) {
  for (const e of list) {
    if (ELEMENTS[e.id]) throw new Error(`要素の id が重なっている：${e.id}`);
    ELEMENTS[e.id] = e;
    ELEMENT_LAYER[e.id] = layer;
  }
}

export const labelOf = (id: string) => ELEMENTS[id]?.label ?? id;
