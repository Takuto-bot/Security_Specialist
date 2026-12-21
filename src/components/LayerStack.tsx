// 立体の層：4つの層を斜め上から見た板にして重ねる。上の板ほど手前。
// シアンの荷物が上から落ち、板の真ん中の穴を通って下の層へ抜けていく。通った板のふちが光る。
// onOpen を渡すと板と右の名前が押せる（Infra 第1段）。「動きを減らす」がオンなら荷物は出さない。
import { memo } from 'react';
import Svg, { Circle, G, Path, Polygon, Text as SText } from 'react-native-svg';
import { LAYERS, type LayerId } from '../data/layers';
import { SVG_BUTTON, useClock } from '../lib/motion';
import { C, LAYER_BLUE, SVG_FONT } from '../theme';

const W = 340;
const CX = 100; // 板の真ん中
const A = 90; // 板の横幅の半分
const B = 42; // 板の縦の半分（斜めに見た奥行き）
const T = 7; // 板の厚み
const TOP = 46; // いちばん上の板の奥の角
const CYCLE = 4600;

// 層ごとに板の上に載せる用語（左・右）
const TILES: Record<LayerId, [string, string]> = {
  application: ['HTTP', 'DNS'],
  transport: ['TCP', 'UDP'],
  internet: ['IP', 'ルータ'],
  link: ['MAC', 'Ethernet'],
};

/** 2つの色を混ぜる（t は b の割合） */
function mix(a: string, b: string, t: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return '#' + x.map((v, i) => Math.round(v * (1 - t) + y[i] * t).toString(16).padStart(2, '0')).join('');
}

/** 層の役割の一言を「、」の後ろで2行に分ける */
const roleLines = (r: string) => (r.includes('、') ? [r.slice(0, r.indexOf('、') + 1), r.slice(r.indexOf('、') + 1)] : [r]);

type Pt = [number, number];
const pts = (ps: Pt[]) => ps.map((p) => p.join(',')).join(' ');

// 板の上の用語の置き場所（u, v）と大きさ・高さ
const SPOTS: [number, number][] = [[0.1, 0.56], [0.56, 0.1]];
const TD = 0.22;
const TH = 12;

function geo(gap: number) {
  const y0 = (i: number) => TOP + i * gap;
  /** 板 i の上の面の点（u, v は 0〜1、lift は面からの高さ） */
  const at = (i: number, u: number, v: number, lift = 0): Pt => [CX + (u - v) * A, y0(i) + (u + v) * B - lift];
  return { y0, at, H: y0(3) + 2 * B + T + 16 };
}

function Plate({ i, g, glow, onPress, label }: { i: number; g: ReturnType<typeof geo>; glow: number; onPress?: () => void; label: string }) {
  const blue = LAYER_BLUE[i];
  const top = mix('#0E1116', blue, 0.16);
  const sideL = mix('#07090C', blue, 0.12);
  const sideR = mix('#050608', blue, 0.08);
  const [back, right, front, left] = [g.at(i, 0, 0), g.at(i, 1, 0), g.at(i, 1, 1), g.at(i, 0, 1)];
  const dn = (p: Pt): Pt => [p[0], p[1] + T];
  const hole = [g.at(i, 0.44, 0.44), g.at(i, 0.56, 0.44), g.at(i, 0.56, 0.56), g.at(i, 0.44, 0.56)];
  const tile = ([u, v]: [number, number], k: number) => {
    const [d, h] = [TD, TH];
    const tp = [g.at(i, u, v, h), g.at(i, u + d, v, h), g.at(i, u + d, v + d, h), g.at(i, u, v + d, h)];
    const bt = [g.at(i, u + d, v), g.at(i, u + d, v + d), g.at(i, u, v + d)];
    return (
      <G key={k}>
        <Polygon points={pts([tp[3], tp[2], bt[1], bt[2]])} fill={mix('#101318', blue, 0.18)} />
        <Polygon points={pts([tp[2], tp[1], bt[0], bt[1]])} fill={mix('#0A0C10', blue, 0.12)} />
        <Polygon points={pts(tp)} fill={mix('#262B33', blue, 0.3)} stroke={mix('#3E444E', blue, 0.4)} strokeWidth={0.8} />
      </G>
    );
  };
  const edge = glow > 0 ? C.acc : mix('#000000', blue, 0.7);
  const body = (
    <>
      <Polygon points={pts([left, front, dn(front), dn(left)])} fill={sideL} />
      <Polygon points={pts([front, right, dn(right), dn(front)])} fill={sideR} />
      <Polygon points={pts([back, right, front, left])} fill={top} stroke={edge} strokeWidth={glow > 0 ? 1.2 + 1.4 * glow : 1} strokeOpacity={glow > 0 ? 0.4 + 0.6 * glow : 0.9} />
      <Polygon points={pts(hole)} fill="#000000" stroke={mix('#000000', blue, 0.5)} strokeWidth={0.8} />
      {SPOTS.map(tile)}
    </>
  );
  if (!onPress) return <G>{body}</G>;
  return (
    <G onPress={onPress} {...SVG_BUTTON} accessibilityLabel={label}>
      {body}
    </G>
  );
}

/** 荷物：いま上にいる板より下の板は、荷物より先に描く（上の板が荷物を隠す） */
function useDrop(gap: number, still: boolean) {
  const t = useClock(!still);
  const g = geo(gap);
  const start = g.y0(0) + B - 70;
  const end = g.y0(3) + B;
  const run = Math.min(((t % CYCLE) / CYCLE) / 0.82, 1);
  const y = start + (end - start) * run;
  const on = !still && run < 1;
  const glow = [0, 1, 2, 3].map((i) => {
    const k = Math.abs(y - (g.y0(i) + B));
    return on && k < 26 ? 1 - k / 26 : 0;
  });
  // 荷物の下にある最初の板
  const below = [0, 1, 2, 3].find((i) => g.y0(i) + B >= y) ?? 4;
  return { g, y, on, glow, below };
}

export const LayerStack = memo(function LayerStack({ width, gap = 68, still, roles = false, onOpen }: { width: number; gap?: number; still: boolean; roles?: boolean; onOpen?: (id: LayerId) => void }) {
  const { g, y, on, glow, below } = useDrop(gap, still);
  const plates = (from: number, to: number) => {
    const out: React.ReactNode[] = [];
    for (let i = from; i >= to; i--) out.push(<Plate key={i} i={i} g={g} glow={glow[i]} label={LAYERS[i].name} onPress={onOpen ? () => onOpen(LAYERS[i].id) : undefined} />);
    return out;
  };
  const packet = on && (
    <G key="pk" pointerEvents="none">
      {[3, 2, 1].map((k) => <Circle key={k} cx={CX} cy={y - k * 9} r={[0, 3.4, 2.8, 2.2][k]} fill={C.acc} opacity={[0, 0.6, 0.38, 0.2][k]} />)}
      <Circle cx={CX} cy={y} r={13} fill={C.acc} opacity={0.22} />
      <Circle cx={CX} cy={y} r={7} fill={C.acc} />
    </G>
  );
  return (
    <Svg fontFamily={SVG_FONT} width={width} height={(width * g.H) / W} viewBox={`0 0 ${W} ${g.H}`}>
      {plates(3, below)}
      {packet}
      {plates(below - 1, 0)}
      {/* 用語の名前は板に隠れないよう最後に描く */}
      <G pointerEvents="none">
        {LAYERS.map((l, i) =>
          SPOTS.map(([u, v], k) => {
            const c = g.at(i, u + TD / 2, v + TD / 2, TH);
            const at = { x: c[0], y: c[1] - 9, fontSize: 11, fontWeight: '700' as const, textAnchor: 'middle' as const };
            return (
              <G key={`${l.id}${k}`}>
                <SText {...at} fill="#000" stroke="#000" strokeWidth={3.5} strokeLinejoin="round">{TILES[l.id][k]}</SText>
                <SText {...at} fill={C.ink}>{TILES[l.id][k]}</SText>
              </G>
            );
          }),
        )}
      </G>
      {LAYERS.map((l, i) => {
        const [, ry] = g.at(i, 1, 0);
        const x = CX + A + 16;
        const lit = glow[i] > 0;
        const text = (
          <>
            <SText x={x} y={ry - (roles ? 10 : 2)} fill={lit ? C.acc : C.dim} fontSize={11} fontWeight="600">{`第${l.no}層`}</SText>
            <SText x={x} y={ry + (roles ? 8 : 15)} fill={C.ink} fontSize={roles ? 14 : 13} fontWeight="700">{l.short}</SText>
            {roles && roleLines(l.role).map((t, k) => <SText key={k} x={x} y={ry + 25 + k * 14} fill={C.sub} fontSize={11}>{t}</SText>)}
          </>
        );
        return onOpen ? (
          <G key={l.id} onPress={() => onOpen(l.id)} {...SVG_BUTTON} accessibilityLabel={`${l.name}。${l.role}`}>
            <Path d={`M${x - 4} ${ry - 26}h${W - x}v56h-${W - x}z`} fill="#000" opacity={0.001} />
            {text}
          </G>
        ) : (
          <G key={l.id}>{text}</G>
        );
      })}
    </Svg>
  );
});
