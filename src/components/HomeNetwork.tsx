// ホームのビジュアライズの絵：用語どうしが線でつながり、シアンの荷物が上の層から下の層へ通っていく
// 荷物が近づいた用語だけ光る。「動きを減らす」がオンなら荷物は出さず、線と用語だけを描く
import { memo, useMemo } from 'react';
import Svg, { Circle, G, Line, Rect, Text as SText } from 'react-native-svg';
import { polyline, textW, useClock } from '../lib/motion';
import { C, SVG_FONT } from '../theme';

const W = 320;
const H = 196;
type N = { x: number; y: number; t: string };
const NODES: Record<string, N> = {
  http: { x: 70, y: 34, t: 'HTTP' },
  dns: { x: 182, y: 26, t: 'DNS' },
  mail: { x: 272, y: 46, t: 'メール' },
  tcp: { x: 120, y: 92, t: 'TCP' },
  port: { x: 236, y: 104, t: 'ポート番号' },
  ip: { x: 64, y: 154, t: 'IPアドレス' },
  router: { x: 170, y: 166, t: 'ルータ' },
  mac: { x: 268, y: 170, t: 'MAC' },
};
const EDGES: [string, string][] = [
  ['http', 'dns'], ['dns', 'mail'], ['http', 'tcp'], ['dns', 'tcp'], ['tcp', 'port'], ['mail', 'port'],
  ['tcp', 'ip'], ['tcp', 'router'], ['ip', 'router'], ['router', 'mac'], ['port', 'mac'],
];
// 荷物の道。2本を交互に通る
const ROUTES = [['http', 'tcp', 'router', 'mac'], ['mail', 'port', 'tcp', 'ip']];
const CYCLE = 4200;

const pill = (n: N) => ({ w: textW(n.t, 12) + 20, h: 26 });

function Packet({ part }: { part: 'dot' | 'glow' }) {
  const t = useClock(true);
  const roads = useMemo(() => ROUTES.map((r) => {
    const pl = polyline(r.map((id) => [NODES[id].x, NODES[id].y]));
    return { r, pl, hits: r.map((id) => [id, pl.nearest([NODES[id].x, NODES[id].y])] as const) };
  }), []);
  const road = roads[Math.floor(t / CYCLE) % roads.length];
  const run = Math.min(((t % CYCLE) / CYCLE) / 0.8, 1);
  const d = run * road.pl.L;
  const els: React.ReactNode[] = [];
  if (part === 'glow') for (const [id, at] of road.hits) {
    const k = Math.abs(d - at);
    if (k < 34) {
      const n = NODES[id];
      const { w, h } = pill(n);
      els.push(<Rect key={id} x={n.x - w / 2 - 3} y={n.y - h / 2 - 3} width={w + 6} height={h + 6} rx={(h + 6) / 2} fill="none" stroke={C.acc} strokeWidth={2} strokeOpacity={1 - k / 34} />);
    }
  }
  if (part === 'dot' && run < 1) {
    [3, 2, 1].forEach((i) => {
      const [x, y] = road.pl.at(Math.max(0, d - i * 8));
      els.push(<Circle key={'t' + i} cx={x} cy={y} r={[0, 3.2, 2.6, 2][i]} fill={C.acc} opacity={[0, 0.7, 0.45, 0.25][i]} />);
    });
    const [x, y] = road.pl.at(d);
    els.push(<Circle key="halo" cx={x} cy={y} r={11} fill={C.acc} opacity={0.22} />);
    els.push(<Circle key="lead" cx={x} cy={y} r={6} fill={C.acc} />);
  }
  return <G pointerEvents="none">{els}</G>;
}

export const HomeNetwork = memo(function HomeNetwork({ width, still }: { width: number; still: boolean }) {
  return (
    <Svg fontFamily={SVG_FONT} width={width} height={(width * H) / W} viewBox={`0 0 ${W} ${H}`}>
      {EDGES.map(([a, b]) => (
        <Line key={a + b} x1={NODES[a].x} y1={NODES[a].y} x2={NODES[b].x} y2={NODES[b].y} stroke={C.line3} strokeWidth={1.2} />
      ))}
      {/* 荷物は用語の下を通る（用語の上では隠れる）。光る輪だけ上に描く */}
      {!still && <Packet part="dot" />}
      {Object.entries(NODES).map(([id, n]) => {
        const { w, h } = pill(n);
        return (
          <G key={id}>
            <Rect x={n.x - w / 2} y={n.y - h / 2} width={w} height={h} rx={h / 2} fill={C.lift} stroke={C.line2} strokeWidth={1} />
            <SText x={n.x} y={n.y + 4.3} fill={C.formal} fontSize={12} fontWeight="600" textAnchor="middle">{n.t}</SText>
          </G>
        );
      })}
      {!still && <Packet part="glow" />}
    </Svg>
  );
});
