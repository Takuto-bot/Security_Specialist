// 第2段「荷物が通る道」と第3段「要素を押す」（キャンバス Stage2B・Stage3）
// 光る荷物が真ん中の道を下りる。道に乗らない要素は横に付け、その矢印の上に灰色の粒を流す。
// 要素を押すと、その要素と関係だけシアンで光り、ほかは暗くなる。光った線の上だけシアンの粒が流れ、荷物と灰色の粒は止める。
import { memo, useMemo } from 'react';
import Svg, { Circle, G, Line, Path, Rect, Text as SText } from 'react-native-svg';
import { APP_MAP, ELEMENTS, OUTSIDE, type MapEdge, type MapNode } from '../data/application';
import { arrowHead, polyline, SVG_BUTTON, useClock, type Pt } from '../lib/motion';
import { HText } from './HText';
import { C, SVG_FONT } from '../theme';

const W = 350;
const H = 560;
const DIM = 0.22;
const CYCLE = 6000;

const edgeMembers = (e: MapEdge) => APP_MAP.ranges.find((r) => r.id === e.from)?.members ?? [e.from];
export const litEdges = (sel: string | null) => (sel ? APP_MAP.edges.filter((e) => edgeMembers(e).includes(sel) || e.to === sel) : []);

function litNodeSet(sel: string | null) {
  const set = new Set<string>();
  if (!sel) return set;
  set.add(sel);
  for (const e of litEdges(sel)) {
    set.add(e.to);
    if (e.to === sel) edgeMembers(e).forEach((m) => set.add(m));
  }
  return set;
}

function Node({ id, n, state, onPress }: { id: string; n: MapNode; state: '' | 'lit' | 'dim'; onPress: (id: string) => void }) {
  const label = ELEMENTS[id]?.label ?? OUTSIDE[id]?.label ?? id;
  const fs = n.fs ?? (n.key ? 16 : 14);
  const r = n.pill ? n.h / 2 : 12;
  const inner = n.pill && !n.out;
  let stroke: string = n.out ? C.dim : n.key ? C.ink : C.line2;
  let sw = n.key ? 2 : n.out ? 1.2 : 1;
  const fill = n.out || inner ? C.bg : C.lift;
  if (inner) stroke = C.line3;
  if (state === 'lit') {
    stroke = C.acc;
    sw = 2.6;
  }
  const lines = n.lines ?? [label];
  const lh = fs + 3;
  const y0 = n.y - ((lines.length - 1) * lh) / 2;
  return (
    <G opacity={state === 'dim' ? DIM : 1} onPress={() => onPress(id)} {...SVG_BUTTON} accessibilityLabel={label}>
      {/* 押せる範囲を最低44にする透明の枠 */}
      <Rect x={n.x - Math.max(n.w, 44) / 2} y={n.y - Math.max(n.h, 44) / 2} width={Math.max(n.w, 44)} height={Math.max(n.h, 44)} fill="#000" opacity={0.001} />
      <Rect x={n.x - n.w / 2} y={n.y - n.h / 2} width={n.w} height={n.h} rx={r} fill={fill} stroke={stroke} strokeWidth={sw} strokeDasharray={n.out ? '4 3' : undefined} />
      {n.cap ? (
        <>
          <SText x={n.x} y={n.y - 2} fill={C.ink} fontSize={13} fontWeight="700" textAnchor="middle">{lines[0]}</SText>
          <SText x={n.x} y={n.y + 13} fill={C.sub} fontSize={10} textAnchor="middle">{n.cap}</SText>
        </>
      ) : (
        lines.map((l, i) => (
          <SText key={i} x={n.x} y={y0 + i * lh + fs * 0.36} fill={inner ? C.formal : C.ink} fontSize={fs} fontWeight={inner ? '600' : '700'} textAnchor="middle">{l}</SText>
        ))
      )}
    </G>
  );
}

const roads = APP_MAP.roads.map((r) => {
  const pl = polyline(r.pts);
  return { ...r, pl, hits: r.via.map((id) => [id, pl.nearest([APP_MAP.nodes[id].x, APP_MAP.nodes[id].y])] as const) };
});

/** 動く部分だけを毎フレーム描き直す */
function Moving({ sel }: { sel: string | null }) {
  const t = useClock(true);
  const flows = useMemo(() => (sel ? litEdges(sel) : APP_MAP.edges.filter((e) => e.side)).map((e) => ({ pl: polyline(e.p as Pt[]), lit: !!sel })), [sel]);
  const els: React.ReactNode[] = [];
  if (!sel) {
    const cyc = Math.floor(t / CYCLE);
    const ph = (t % CYCLE) / CYCLE;
    const road = roads[cyc % 2];
    const run = Math.min(ph / 0.82, 1);
    const dist = run * road.pl.L;
    for (const [id, d] of road.hits) {
      const k = Math.abs(dist - d);
      if (k < 40) {
        const n = APP_MAP.nodes[id];
        const r = n.pill ? n.h / 2 + 3 : 15;
        els.push(<Rect key={'g' + id} x={n.x - n.w / 2 - 3} y={n.y - n.h / 2 - 3} width={n.w + 6} height={n.h + 6} rx={r} fill="none" stroke={C.acc} strokeWidth={2} strokeOpacity={1 - k / 40} />);
      }
    }
    if (run < 1) {
      [3, 2, 1].forEach((i) => {
        const [x, y] = road.pl.at(Math.max(0, dist - i * 9));
        els.push(<Circle key={'t' + i} cx={x} cy={y} r={[0, 3.4, 2.8, 2.2][i]} fill={C.acc} opacity={[0, 0.7, 0.45, 0.25][i]} />);
      });
      const [x, y] = road.pl.at(dist);
      els.push(<Circle key="halo" cx={x} cy={y} r={12} fill={C.acc} opacity={0.25} />);
      els.push(<Circle key="lead" cx={x} cy={y} r={7} fill={C.acc} />);
    }
  }
  flows.forEach((f, fi) => {
    const n = f.lit ? 3 : 2;
    for (let k = 0; k < n; k++) {
      const ph = (t / 1200 + k / n) % 1;
      const [x, y] = f.pl.at(ph * f.pl.L);
      els.push(<Circle key={`f${fi}-${k}`} cx={x} cy={y} r={f.lit ? 3 : 2.5} fill={f.lit ? C.acc : C.flow} opacity={f.lit ? 1 : 0.55} />);
    }
  });
  return <G pointerEvents="none">{els}</G>;
}

export const LayerPathMap = memo(function LayerPathMap({ width, sel, still, onPress }: { width: number; sel: string | null; still: boolean; onPress: (id: string) => void }) {
  const lit = litEdges(sel);
  const litIds = new Set(lit.map((e) => e.id));
  const nodes = litNodeSet(sel);
  const st = (id: string): '' | 'lit' | 'dim' => (!sel ? '' : nodes.has(id) ? 'lit' : 'dim');
  return (
    <Svg fontFamily={SVG_FONT} width={width} height={(H * width) / W} viewBox={`0 0 ${W} ${H}`} accessibilityLabel="アプリケーション層の荷物の通り道。使う人の道具からHTTPかメール、ドメイン名、メッセージを通ってトランスポート層へ渡る">
      <Rect x={1} y={1} width={348} height={76} rx={14} fill={C.tabBar} stroke={C.line3} strokeDasharray="4 4" opacity={sel ? 0.5 : 1} />
      <SText x={14} y={19} fill={C.sub} fontSize={11}>使う人の道具</SText>
      <Rect x={1} y={492} width={348} height={66} rx={14} fill={C.tabBar} stroke={C.line3} strokeDasharray="4 4" opacity={sel ? 0.5 : 1} />
      <SText x={14} y={510} fill={C.sub} fontSize={11}>↓ トランスポート層へ渡す</SText>
      {APP_MAP.ranges.map((r) => (
        <G key={r.id} opacity={sel && !r.members.some((m) => nodes.has(m)) ? DIM : 1}>
          <Rect x={r.x} y={r.y} width={r.w} height={r.h} rx={12} fill="none" stroke={C.line3} strokeDasharray="3 3" />
          <SText x={r.x + 8} y={r.y + 15} fill={C.dim} fontSize={11}>{r.label}</SText>
        </G>
      ))}
      {APP_MAP.edges.map((e) => {
        const on = litIds.has(e.id);
        const [[x1, y1], [x2, y2]] = e.p;
        return (
          <G key={e.id} opacity={sel && !on ? DIM : 1}>
            <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={on ? C.acc : C.line3} strokeWidth={on ? 2.6 : 1.6} />
            <Path d={arrowHead(x1, y1, x2, y2)} fill={on ? C.acc : C.faint} />
            <HText x={e.lx} y={e.ly + 4} fill={on ? C.acc : C.sub} fontSize={12} fontWeight={on ? '700' : '400'} textAnchor={e.a} halo={C.bg} haloWidth={6}>{e.lab}</HText>
            {e.cap && <SText x={e.lx} y={e.ly + 20} fill={C.dim} fontSize={11} textAnchor={e.a}>{e.cap}</SText>}
          </G>
        );
      })}
      {Object.entries(APP_MAP.nodes).map(([id, n]) => (
        <Node key={id} id={id} n={n} state={st(id)} onPress={onPress} />
      ))}
      {!still && <Moving sel={sel} />}
    </Svg>
  );
});
