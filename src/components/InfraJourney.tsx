// Infra 第1段「動く旅」（キャンバス InfraFlow.dc.html）
// 送る人・ルータ・受ける人の3列に層を積む。光る荷物が送る人の4層を下り、ルータで第2層まで上ってまた下り、
// 受ける人の4層を上る。1周7秒。下りるたびに大きく（包む）、上るたびに小さく（ほどく）。通った層のブロックが光る。
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SText } from 'react-native-svg';
import { LAYERS, type LayerId } from '../data/layers';
import { useClock, polyline, type Pt } from '../lib/motion';
import { HText } from './HText';
import { C, LAYER_BLUE, SVG_FONT } from '../theme';
import { NextIcon } from './Icons';

const W = 350;
const H = 560;
const PATH: Pt[] = [[56, 50], [56, 522], [163, 522], [163, 358], [187, 358], [187, 522], [294, 522], [294, 50]];
const PATH_D = 'M' + PATH.map((p) => p.join(' ')).join(' L');
const ROUTE = polyline(PATH);
const CYCLE = 7000;
const ROW_Y = [114, 226, 338, 450]; // 上から 第4層〜第1層
const COL_X = [14, 133, 252]; // 送る人・ルータ・受ける人
const BAND_TOP = [60, 172, 284, 396];
// 荷物の大きさ（包む・ほどく）[1周の中の位置, 倍率]
const SIZE: [number, number][] = [[0, 0.8], [0.056, 1], [0.13, 1.2], [0.204, 1.4], [0.278, 1.6], [0.722, 1.4], [0.796, 1.2], [0.87, 1], [0.944, 0.8], [1, 0.8]];
// ブロックが光る時 [列, 行, 1周の中の位置]
const FLASH: [number, number, number][] = [[0, 0, 0.056], [0, 1, 0.13], [0, 2, 0.204], [0, 3, 0.278], [1, 2, 0.5], [2, 3, 0.722], [2, 2, 0.796], [2, 1, 0.87], [2, 0, 0.944]];

const lerpTable = (tbl: [number, number][], x: number) => {
  for (let i = 1; i < tbl.length; i++) {
    if (x <= tbl[i][0]) {
      const [x0, y0] = tbl[i - 1];
      const [x1, y1] = tbl[i];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
    }
  }
  return tbl[tbl.length - 1][1];
};

function Packet() {
  const t = useClock(true);
  const ph = (t % CYCLE) / CYCLE;
  const k = lerpTable(SIZE, ph);
  const at = (p: number) => ROUTE.at((((p % 1) + 1) % 1) * ROUTE.L);
  const [x, y] = at(ph);
  return (
    <G>
      {FLASH.map(([c, r, p], i) => {
        const dd = Math.min(Math.abs(ph - p), 1 - Math.abs(ph - p));
        const o = dd < 0.04 ? 1 - dd / 0.04 : 0;
        return <Rect key={i} x={COL_X[c] - 2} y={ROW_Y[r] - 2} width={88} height={44} rx={10} fill="none" stroke={C.acc} strokeWidth={2} strokeOpacity={o} />;
      })}
      {[1, 2, 3, 4, 5, 6].map((i) => {
        const [ax, ay] = at(ph - i / 7);
        return <Circle key={'a' + i} cx={ax} cy={ay} r={2} fill={C.acc} opacity={0.35} />;
      })}
      {[3, 2, 1].map((i) => {
        const [tx, ty] = at(ph - i * 0.0115);
        return <Circle key={'t' + i} cx={tx} cy={ty} r={3} fill={C.acc} opacity={[0, 0.7, 0.45, 0.25][i]} />;
      })}
      <Circle cx={x} cy={y} r={11 * k} fill={C.acc} opacity={0.25} />
      <Circle cx={x} cy={y} r={6 * k} fill={C.acc} />
    </G>
  );
}

export function InfraJourney({ width, still, current, onOpen }: { width: number; still: boolean; current?: LayerId; onOpen: (id: LayerId) => void }) {
  const k = width / W;
  return (
    <View style={{ width, height: H * k }}>
      {LAYERS.map((l, i) => (
        <Pressable
          key={l.id}
          accessibilityRole="button"
          accessibilityLabel={`${l.name}を開く：${l.role}`}
          onPress={() => onOpen(l.id)}
          style={({ pressed }) => [
            s.band,
            { top: BAND_TOP[i] * k, height: 104 * k, backgroundColor: pressed ? C.lift : C.face },
            current === l.id && { borderColor: C.acc, borderWidth: 2 },
          ]}
        >
          <View style={s.chev}><NextIcon color={C.faint} size={16} /></View>
        </Pressable>
      ))}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg fontFamily={SVG_FONT} width={width} height={H * k} viewBox={`0 0 ${W} ${H}`}>
          <Path d={PATH_D} fill="none" stroke={C.line2} strokeWidth={2} strokeLinejoin="round" />
          <Path d="M294 44 L289 54 L299 54 Z" fill={C.faint} />
          {LAYERS.map((l, r) => (
            <G key={l.id}>
              <HText x={175} y={BAND_TOP[r] + 21} fill={C.ink} fontSize={14} fontWeight="700" textAnchor="middle" halo={C.face} haloWidth={6}>{l.name}</HText>
              <HText x={175} y={BAND_TOP[r] + 39} fill={C.sub} fontSize={11} textAnchor="middle" halo={C.face} haloWidth={6}>{l.role}</HText>
              {COL_X.map((x, c) => (c === 1 && r < 2 ? null : (
                <G key={c}>
                  <Rect x={x} y={ROW_Y[r]} width={84} height={40} rx={8} fill={LAYER_BLUE[r]} />
                  <SText x={x + 42} y={ROW_Y[r] + 25} fill={r < 2 ? '#000' : '#fff'} fontSize={15} fontWeight="700" textAnchor="middle">{String(l.no)}</SText>
                </G>
              )))}
            </G>
          ))}
          {/* 送る人（スマホ）・ルータ・受ける人（サーバ） */}
          <G transform="translate(43,2) scale(1.08)" fill="none" stroke={C.ink} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
            <Rect x={6} y={1} width={12} height={22} rx={3} /><Path d="M10 19h4" />
          </G>
          <G transform="translate(162,2) scale(1.08)" fill="none" stroke={C.ink} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
            <Rect x={2} y={12} width={20} height={9} rx={2} /><Path d="M7 12V5" /><Path d="M17 12V5" />
          </G>
          <G transform="translate(281,2) scale(1.08)" fill="none" stroke={C.ink} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
            <Rect x={3} y={2} width={18} height={6} rx={1.5} /><Rect x={3} y={9} width={18} height={6} rx={1.5} /><Rect x={3} y={16} width={18} height={6} rx={1.5} />
          </G>
          <SText x={56} y={42} fill={C.sub} fontSize={11} textAnchor="middle">送る人</SText>
          <SText x={175} y={42} fill={C.sub} fontSize={11} textAnchor="middle">ルータ</SText>
          <SText x={294} y={42} fill={C.sub} fontSize={11} textAnchor="middle">受ける人</SText>
          <SText x={56} y={548} fill={C.sub} fontSize={11} textAnchor="middle">包んで送る ↓</SText>
          <SText x={175} y={548} fill={C.sub} fontSize={11} textAnchor="middle">ケーブル・無線</SText>
          <SText x={294} y={548} fill={C.sub} fontSize={11} textAnchor="middle">ほどいて受け取る ↑</SText>
          {!still && <Packet />}
        </Svg>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  band: { position: 'absolute', left: 0, right: 0, borderRadius: 16, borderWidth: 1, borderColor: C.line },
  chev: { position: 'absolute', right: 12, top: 10 },
});
