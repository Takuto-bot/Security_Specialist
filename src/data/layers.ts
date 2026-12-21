// ①の4つの層。上から順（アプリケーション層＝第4層）
export type LayerId = 'application' | 'transport' | 'internet' | 'link';

export type Layer = { id: LayerId; no: 1 | 2 | 3 | 4; name: string; short: string };

export const LAYERS: Layer[] = [
  { id: 'application', no: 4, name: 'アプリケーション層', short: 'アプリ層' },
  { id: 'transport', no: 3, name: 'トランスポート層', short: 'トランスポート層' },
  { id: 'internet', no: 2, name: 'インターネット層', short: 'インターネット層' },
  { id: 'link', no: 1, name: 'ネットワークインタフェース層', short: 'インタフェース層' },
];

export const layerById = (id: string) => LAYERS.find((l) => l.id === id);
