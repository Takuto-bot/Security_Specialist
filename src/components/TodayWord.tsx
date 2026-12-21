// 今日の一語：大きな文字の用語から、つながる語へ細い線がのびる。線を光の粒が順に走る
import { memo } from 'react';
import Svg, { Circle, G, Path, Rect, Text as SText } from 'react-native-svg';
import { ELEMENTS } from '../data/infra';
import { neighbors } from '../lib/today';
import { useClock } from '../lib/motion';
import { C, SVG_FONT } from '../theme';

export const TODAY_H = 400;
const INTRO = 1400; // 線がのび終わるまで
const LEG = 1200; // 粒が1本を走る時間

const em = (c: string) => (/[A-Z]/.test(c) ? 0.74 : /[a-z]/.test(c) ? 0.58 : /[0-9]/.test(c) ? 0.64 : /[\x00-\x7F]/.test(c) ? 0.4 : 1);

type Pt = [number, number];
const ease = (x: number) => 1 - Math.pow(1 - Math.max(0, x), 3);

export const TodayWord = memo(function TodayWord({ id, width, still }: { id: string; width: number; still: boolean }) {
  const t = useClock(!still);
  const word = ELEMENTS[id].label.replace(/\u200b/g, '');
  const wordEm = [...word].reduce((s, c) => s + em(c), 0);
  const fs = Math.max(48, Math.min(150, (width - 12) / wordEm));
  const ww = Math.min(wordEm * fs, width - 6);
  const top = 150;
  const bot = top + fs * 0.92;
  const terms = neighbors(id);
  // 線の始まり（文字のふち）と終わり（画面の端の語）、語の寄せ方
  const slots: { a: Pt; b: Pt; anchor: 'start' | 'end'; ty: number }[] = [
    { a: [ww * 0.28, top + fs * 0.08], b: [28, 54], anchor: 'start', ty: 40 },
    { a: [ww * 0.82, top + fs * 0.12], b: [width - 28, 96], anchor: 'end', ty: 82 },
    { a: [ww * 0.2, bot], b: [34, TODAY_H - 44], anchor: 'start', ty: TODAY_H - 18 },
    { a: [ww * 0.78, bot], b: [width - 34, TODAY_H - 78], anchor: 'end', ty: TODAY_H - 52 },
    { a: [ww * 0.55, top], b: [width * 0.56, 22], anchor: 'start', ty: 14 },
  ];
  const legs = terms.map((name, i) => ({ name, ...slots[i] }));
  const live = still ? -1 : t < INTRO ? -1 : Math.floor((t - INTRO) / LEG) % legs.length;
  const u = still ? 0 : ((t - INTRO) % LEG) / LEG;
  return (
    <Svg fontFamily={SVG_FONT} width={width} height={TODAY_H} accessibilityLabel={`${word}。つながる語：${terms.join('、')}`}>
      {legs.map((l, i) => {
        const len = Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]);
        const p = still ? 1 : Math.min(1, Math.max(0, (t - i * 160) / (INTRO - 4 * 160)));
        const on = i === live;
        const lab = l.anchor === 'start' ? l.b[0] - 6 : l.b[0] + 6;
        return (
          <G key={l.name}>
            <Path d={`M${l.a[0]} ${l.a[1]}L${l.b[0]} ${l.b[1]}`} stroke={C.acc} strokeOpacity={on ? 0.95 : 0.45} strokeWidth={on ? 1.4 : 1} strokeDasharray={`${len}`} strokeDashoffset={len * (1 - p)} />
            {p >= 1 && <Circle cx={l.b[0]} cy={l.b[1]} r={on && u > 0.85 ? 4.5 : 3} fill={C.acc} />}
            {p >= 1 && (
              <SText x={lab} y={l.ty} fill={on && u > 0.6 ? C.ink : C.sub} fontSize={13} fontWeight={on ? '700' : '500'} textAnchor={l.anchor}>
                {l.name}
              </SText>
            )}
            {on && <Circle cx={l.a[0] + (l.b[0] - l.a[0]) * u} cy={l.a[1] + (l.b[1] - l.a[1]) * u} r={4} fill={C.acc} />}
          </G>
        );
      })}
      <SText x={-3} y={top + fs * 0.86} fill={C.ink} fontSize={fs} fontWeight="900" letterSpacing={-fs * 0.03}>
        {word}
      </SText>
      {/* 最初の一度だけ、黒い幕が右へ抜けて文字が現れる */}
      {!still && t < 900 && <Rect x={-3 + (ww + 10) * Math.min(1, ease(t / 700))} y={top - 4} width={width + 10} height={fs * 1.1} fill={C.bg} />}
    </Svg>
  );
});
