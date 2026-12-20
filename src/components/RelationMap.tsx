// 第4段 関係タブ：その要素を中心にした関係マップ。線の上を灰色の粒が流れる
// 中の要素は押したときの動きで見た目を分ける（› 移る / 破線 似た仕組み / 下線 用語 / 破線の枠 層の外・②へ）
import { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Rect, Text as SText } from 'react-native-svg';
import { ELEMENTS, ELEMENT_LAYER, LAYER_DATA } from '../data/infra';
import type { Element, Link } from '../data/types';
import { polyline, SVG_BUTTON, textW, useClock, type Pt } from '../lib/motion';
import { HText } from './HText';
import { C, KIND, SVG_FONT } from '../theme';

const W = 350;
export const linkLabel = (l: Link) => ('label' in l && l.label) || ('to' in l && l.to ? ELEMENTS[l.to].label : '');
const TYPE_NAME: Record<Link['type'], string> = { move: '移る', leaf: '一言', term: '用語', cmp: '比べる', crypto: '②へ', ext: '別の層' };

/** 長い名前を2行にする。「・」→ 見えない区切り（\u200b）→ 層のマップでの改行、の順に探す */
function breakLabel(l: Link, lab: string): string[] {
  const at = (k: number, skip: number) => [lab.slice(0, k + (skip ? 0 : 1)), lab.slice(k + 1)].map((t) => t.replace(/\u200b/g, ''));
  if (lab.includes('・')) return at(lab.indexOf('・'), 0);
  if (lab.includes('\u200b')) return at(lab.indexOf('\u200b'), 1);
  const ml = l.type === 'move' ? LAYER_DATA[ELEMENT_LAYER[l.to]]?.map.nodes[l.to]?.lines : undefined;
  return ml ?? [lab];
}

type Placed = { l: Link; lab: string; lines: string[]; fs: number; two: boolean; w: number; h: number; x: number; y: number; below: boolean };

function layout(e: Element) {
  const ls = e.links;
  const n = ls.length;
  const cw = Math.max(textW(e.label, 17) + 40, 96);
  const ch = 48;
  const H = n > 5 ? 420 : 360;
  const cx = W / 2;
  const cy = H / 2;
  const R = { x: 118, y: H / 2 - 46 };
  const off = n % 4 === 0 ? Math.PI / n : 0;
  const P: Placed[] = ls.map((l, i) => {
    const ang = -Math.PI / 2 + off + (i * 2 * Math.PI) / n;
    const lab = linkLabel(l);
    const small = l.type === 'leaf' || l.type === 'term';
    const fs = small ? 12 : 13;
    let lines = [lab.replace(/\u200b/g, '')];
    if (textW(lines[0], fs) > 112) lines = breakLabel(l, lab);
    const two = l.type === 'ext' || l.type === 'crypto';
    const cap = l.type === 'crypto' ? '②へ' : l.type === 'ext' ? l.go.layer : '';
    const w = Math.min(Math.max(textW(cap, 10), ...lines.map((t) => textW(t, fs))) + (l.type === 'move' ? 42 : 24), 150);
    const h = (small ? 28 : 34) + (lines.length - 1) * 16 + (two ? 10 : 0);
    let x = cx + R.x * Math.cos(ang);
    const y = cy + R.y * Math.sin(ang);
    x = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, x));
    return { l, lab: lines.join(''), lines, fs, two, w, h, x, y, below: Math.sin(ang) > 0.25 };
  });
  // 中心や、ほかの箱と重なったら縦にずらす
  const hit = (a: { x: number; y: number; w: number; h: number }, b: typeof a, g: number) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 8 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + g;
  const Cn = { x: cx, y: cy, w: cw, h: ch };
  for (let it = 0; it < 30; it++) {
    let moved = false;
    for (const p of P) if (hit(p, Cn, 30)) { p.y = cy + (p.y >= cy ? 1 : -1) * ((p.h + ch) / 2 + 30); moved = true; }
    for (let i = 0; i < P.length; i++)
      for (let j = i + 1; j < P.length; j++) {
        const p = P[i], q = P[j];
        if (hit(p, q, 22)) {
          const d = ((p.h + q.h) / 2 + 22 - Math.abs(p.y - q.y)) / 2 + 1;
          const sg = p.y <= q.y ? -1 : 1;
          p.y += sg * d;
          q.y -= sg * d;
          moved = true;
        }
      }
    for (const p of P) p.y = Math.max(p.h / 2 + 20, Math.min(H - p.h / 2 - 20, p.y));
    if (!moved) break;
  }
  const edge = (px: number, py: number, hw: number, hh: number, dx: number, dy: number): Pt => {
    const k = Math.min(Math.abs(dx) > 1e-6 ? hw / Math.abs(dx) : 1e9, Math.abs(dy) > 1e-6 ? hh / Math.abs(dy) : 1e9);
    return [px + dx * k, py + dy * k];
  };
  const lines = P.map((p) => {
    const L = Math.hypot(p.x - cx, p.y - cy) || 1;
    const ux = (p.x - cx) / L, uy = (p.y - cy) / L;
    return [edge(cx, cy, cw / 2 + 2, ch / 2 + 2, ux, uy), edge(p.x, p.y, p.w / 2 + 2, p.h / 2 + 2, -ux, -uy)] as [Pt, Pt];
  });
  return { P, lines, H, cx, cy, cw, ch };
}

function Flow({ lines }: { lines: [Pt, Pt][] }) {
  const t = useClock(true);
  const pls = useMemo(() => lines.map((l) => polyline(l)), [lines]);
  return (
    <G pointerEvents="none">
      {pls.map((pl, i) =>
        [0, 1].map((k) => {
          const [x, y] = pl.at(((t / 1400 + k / 2 + i * 0.13) % 1) * pl.L);
          return <Circle key={`${i}-${k}`} cx={x} cy={y} r={2.2} fill={C.flow} opacity={0.5} />;
        }),
      )}
    </G>
  );
}

export const RelationMap = memo(function RelationMap({ e, width, still, onPick }: { e: Element; width: number; still: boolean; onPick: (i: number) => void }) {
  const { P, lines, H, cx, cy, cw, ch } = useMemo(() => layout(e), [e]);
  const k = KIND[e.kind];
  return (
    <View>
      <View style={s.fig}>
        <Svg fontFamily={SVG_FONT} width={width - 2} height={((width - 2) * H) / W} viewBox={`0 0 ${W} ${H}`} accessibilityLabel={`${e.label}を中心にした関係マップ`}>
          {P.map((p, i) => {
            const [[x1, y1], [x2, y2]] = lines[i];
            const dash = p.l.type === 'cmp' ? '5 4' : p.l.type === 'crypto' ? '2 4' : undefined;
            return <Line key={'l' + i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.line3} strokeWidth={1.4} strokeDasharray={dash} />;
          })}
          {!still && <Flow lines={lines} />}
          <Rect x={cx - cw / 2} y={cy - ch / 2} width={cw} height={ch} rx={12} fill={C.lift} stroke={C.ink} strokeWidth={2} />
          <Circle cx={cx - cw / 2 + 13} cy={cy} r={4} fill={k.color} />
          <SText x={cx + 4} y={cy + 6} fill={C.ink} fontSize={17} fontWeight="700" textAnchor="middle">{e.label}</SText>
          {P.map((p, i) => <Box key={i} p={p} onPress={() => onPick(i)} />)}
        </Svg>
      </View>
      <View style={s.legend}>
        <Text style={s.lg}><Text style={{ color: C.ink, fontWeight: '700' }}>›</Text> 押すと移る</Text>
        <Text style={s.lg}>┄ 似た仕組み</Text>
        <Text style={[s.lg, { textDecorationLine: 'underline' }]}>用語</Text>
        <Text style={s.lg}>破線の枠 層の外・②へ</Text>
      </View>
    </View>
  );
});

function Box({ p, onPress }: { p: Placed; onPress: () => void }) {
  const { l, fs, w, h, x, y, lines, two } = p;
  const bx = x - w / 2;
  const by = y - h / 2;
  const lh = 16;
  const ty0 = y - ((lines.length - 1) * lh) / 2 - (two ? 6 : 0) + fs * 0.36;
  const vy = p.below ? y + h / 2 + 16 : y - h / 2 - 7;
  const txt = (fill: string, wt: '600' | '700', dx = 0, underline = false) =>
    lines.map((t, i) => (
      <SText key={i} x={x + dx} y={ty0 + i * lh} fill={fill} fontSize={fs} fontWeight={wt} textAnchor="middle" textDecoration={underline ? 'underline' : undefined}>{t}</SText>
    ));
  let body: React.ReactNode;
  if (l.type === 'move') {
    const kc = KIND[ELEMENTS[l.to].kind].color;
    body = (
      <>
        <Rect x={bx} y={by} width={w} height={h} rx={12} fill={C.lift} stroke={C.faint} strokeWidth={1} />
        <Circle cx={bx + 11} cy={y} r={3.5} fill={kc} />
        {txt(C.ink, '700', 2)}
        <SText x={bx + w - 10} y={y + 5} fill={C.dim} fontSize={13} textAnchor="middle">›</SText>
      </>
    );
  } else if (two) {
    const crypto = l.type === 'crypto';
    body = (
      <>
        <Rect x={bx} y={by} width={w} height={h} rx={12} fill={C.bg} stroke={crypto ? KIND.proto.color : C.dim} strokeWidth={1.2} strokeDasharray="4 3" />
        {txt(C.ink, '700')}
        <SText x={x} y={by + h - 8} fill={crypto ? '#B9A3F0' : C.sub} fontSize={10} textAnchor="middle">{crypto ? '②へ' : l.type === 'ext' ? l.go.layer : ''}</SText>
      </>
    );
  } else if (l.type === 'cmp') {
    body = (
      <>
        <Rect x={bx} y={by} width={w} height={h} rx={12} fill={C.face} stroke={C.faint} strokeWidth={1} strokeDasharray="5 4" />
        {txt(C.ink, '600')}
      </>
    );
  } else {
    body = (
      <>
        <Rect x={bx} y={by} width={w} height={h} rx={lines.length > 1 ? 12 : h / 2} fill={C.bg} stroke={C.line2} strokeWidth={1} />
        {txt(C.formal, '600', 0, l.type === 'term')}
      </>
    );
  }
  return (
    <G onPress={onPress} {...SVG_BUTTON} accessibilityLabel={`${p.lab}（${TYPE_NAME[l.type]}・${l.verb}）`}>
      <Rect x={bx - 4} y={Math.min(by, vy - 12) - 2} width={w + 8} height={h + 26} fill="#000" opacity={0.001} />
      <HText x={x} y={vy} fill={C.sub} fontSize={11} textAnchor="middle" halo={C.face} haloWidth={5}>{l.verb}</HText>
      {body}
    </G>
  );
}

const s = StyleSheet.create({
  fig: { backgroundColor: C.face, borderWidth: 1, borderColor: C.line, borderRadius: 16, overflow: 'hidden' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 6, marginTop: 10, paddingHorizontal: 2 },
  lg: { fontSize: 12, color: C.sub },
});
