// ①の4つの層。上から順（アプリケーション層＝第4層）
export type LayerId = 'application' | 'transport' | 'internet' | 'link';

export type Layer = { id: LayerId; no: 1 | 2 | 3 | 4; name: string; short: string; role: string; ready: boolean };

export const LAYERS: Layer[] = [
  { id: 'application', no: 4, name: 'アプリケーション層', short: 'アプリ層', role: '何をやりとりするか', ready: true },
  { id: 'transport', no: 3, name: 'トランスポート層', short: 'トランスポート層', role: 'どのアプリに、どう届けるか', ready: false },
  { id: 'internet', no: 2, name: 'インターネット層', short: 'インターネット層', role: 'どのネットワークの、どの機器へ', ready: false },
  { id: 'link', no: 1, name: 'ネットワークインタフェース層', short: 'インタフェース層', role: '隣の機器まで届ける', ready: false },
];

export const layerById = (id: string) => LAYERS.find((l) => l.id === id);
