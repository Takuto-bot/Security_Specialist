// 第2段「荷物が通る道」と第3段「要素を押す」（キャンバス Stage2B・Stage3）
// 光る荷物が真ん中の道を下りる。道に乗らない要素は横に付け、その矢印の上に灰色の粒を流す。
// 要素を押すと、その要素と関係だけシアンで光り、ほかは暗くなる。光った線の上だけシアンの粒が流れ、荷物と灰色の粒は止める。
import { memo, useMemo } from 'react';
import Svg, { Circle, G, Line, Path, Rect, Text as SText } from 'react-native-svg';
import { ELEMENTS } from '../data/infra';
import type { LayerData, LayerMap, MapNode, Outside } from '../data/types';
import { arrowHead, polyline, SVG_BUTTON, useClock, type Pt } from '../lib/motion';
import { HText } from './HText';
import { C, SVG_FONT } from '../theme';

const W = 350;
const DIM = 0.22;
const CYCLE = 6000;

/** 矢印の端がまとまり（range）なら、その中の要素全部を指す */
const members = (m: LayerMap, id: string) => m.ranges.find((r) => r.id === id)?.members ?? [id];
const litEdges = (m: LayerMap, sel: string | null) => (sel ? m.edges.filter((e) => members(m, e.from).includes(sel) || members(m, e.to).includes(sel)) : []);

function litNodeSet(m: LayerMap, sel: string | null) {
  const set = new Set<string>();
  if (!sel) return set;
  set.add(sel);
  for (const e of litEdges(m, sel)) {
    const from = members(m, e.from);
    const to = members(m, e.to);
    // 押した側のまとまりの仲間は光らせず、相手の側だけ光らせる
    (from.includes(sel) ? to : from).forEach((x) => set.add(x));
  }
  return set;
}

function Node({ id, n, outside, state, onPress }: { id: string; n: MapNode; outside: Record<string, Outside>; state: '' | 'lit' | 'dim'; onPress: (id: string) => void }) {
  const label = outside[id]?.label ?? ELEMENTS[id]?.label ?? id;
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

const roadsOf = (m: LayerMap) =>
  m.roads.map((r) => {
    const pl = polyline(r.pts);
    return { ...r, pl, hits: r.via.map((id) => [id, pl.nearest([m.nodes[id].x, m.nodes[id].y])] as const) };
  });

/** 動く部分だけを毎フレーム描き直す */
function Moving({ m, sel }: { m: LayerMap; sel: string | null }) {
  const t = useClock(true);
  const roads = useMemo(() => roadsOf(m), [m]);
  const flows = useMemo(() => (sel ? litEdges(m, sel) : m.edges.filter((e) => e.side)).map((e) => ({ pl: polyline(e.p as Pt[]), lit: !!sel })), [m, sel]);
  const els: React.ReactNode[] = [];
  if (!sel) {
    const cyc = Math.floor(t / CYCLE);
    const ph = (t % CYCLE) / CYCLE;
    const road = roads[cyc % roads.length];
    const run = Math.min(ph / 0.82, 1);
    const dist = run * road.pl.L;
    for (const [id, d] of road.hits) {
      const k = Math.abs(dist - d);
      if (k < 40) {
        const n = m.nodes[id];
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

export const LayerPathMap = memo(function LayerPathMap({ data, width, sel, still, onPress }: { data: LayerData; width: number; sel: string | null; still: boolean; onPress: (id: string) => void }) {
  const m = data.map;
  const H = m.h;
  const bx = m.bandAlign === 'end' ? W - 14 : 14;
  const lit = litEdges(m, sel);
  const litIds = new Set(lit.map((e) => e.id));
  const nodes = litNodeSet(m, sel);
  const st = (id: string): '' | 'lit' | 'dim' => (!sel ? '' : nodes.has(id) ? 'lit' : 'dim');
  return (
    <Svg fontFamily={SVG_FONT} width={width} height={(H * width) / W} viewBox={`0 0 ${W} ${H}`} accessibilityLabel={m.aria}>
      <Rect x={1} y={1} width={348} height={76} rx={14} fill={C.tabBar} stroke={C.line3} strokeDasharray="4 4" opacity={sel ? 0.5 : 1} />
      <SText x={bx} y={19} fill={C.sub} fontSize={11} textAnchor={m.bandAlign ?? 'start'}>{m.top}</SText>
      <Rect x={1} y={H - 68} width={348} height={66} rx={14} fill={C.tabBar} stroke={C.line3} strokeDasharray="4 4" opacity={sel ? 0.5 : 1} />
      <SText x={bx} y={H - 50} fill={C.sub} fontSize={11} textAnchor={m.bandAlign ?? 'start'}>{m.bottom}</SText>
      {m.ranges.map((r) => (
        <G key={r.id} opacity={sel && !r.members.some((x) => nodes.has(x)) ? DIM : 1}>
          <Rect x={r.x} y={r.y} width={r.w} height={r.h} rx={12} fill="none" stroke={C.line3} strokeDasharray="3 3" />
          <SText x={r.members.length ? r.x + 8 : r.x + r.w / 2} y={r.members.length ? r.y + 15 : r.y + r.h / 2 + 4} fill={C.dim} fontSize={11} textAnchor={r.members.length ? 'start' : 'middle'}>{r.label}</SText>
        </G>
      ))}
      {m.edges.map((e) => {
        const on = litIds.has(e.id);
        const [[x1, y1], [x2, y2]] = e.p;
        return (
          <G key={e.id} opacity={sel && !on ? DIM : 1}>
            <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={on ? C.acc : C.line3} strokeWidth={on ? 2.6 : 1.6} strokeDasharray={e.dash ? '4 4' : undefined} />
            {!e.noHead && <Path d={arrowHead(x1, y1, x2, y2)} fill={on ? C.acc : C.faint} />}
            {!!e.lab && <HText x={e.lx} y={e.ly + 4} fill={on ? C.acc : C.sub} fontSize={12} fontWeight={on ? '700' : '400'} textAnchor={e.a} halo={C.bg} haloWidth={6}>{e.lab}</HText>}
            {e.cap && <SText x={e.lx} y={e.ly + 20} fill={C.dim} fontSize={11} textAnchor={e.a}>{e.cap}</SText>}
          </G>
        );
      })}
      {m.notes?.map((n, i) => (
        <SText key={'n' + i} x={n.x} y={n.y} fill={C.dim} fontSize={11} textAnchor={n.a ?? 'start'} opacity={sel && !(n.near && nodes.has(n.near)) ? DIM : 1}>{n.t}</SText>
      ))}
      {Object.entries(m.nodes).map(([id, n]) => (
        <Node key={id} id={id} n={n} outside={data.outside} state={st(id)} onPress={onPress} />
      ))}
      {!still && <Moving m={m} sel={sel} />}
    </Svg>
  );
});
