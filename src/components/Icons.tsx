// アイコン：線だけ（太さ1.8・角は丸く）、24×24の枠。絵文字は使わない
import Svg, { Circle, Path, Rect } from 'react-native-svg';

type P = { color: string; size?: number };
const S = ({ size = 22, color, children }: P & { children: React.ReactNode }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </Svg>
);

export const BackIcon = (p: P) => <S {...p}><Path d="M15 5l-7 7 7 7" /></S>;
export const NextIcon = (p: P) => <S {...p}><Path d="M9 5l7 7-7 7" /></S>;
export const SearchIcon = (p: P) => <S {...p}><Circle cx={11} cy={11} r={7} /><Path d="M20 20l-4-4" /></S>;
export const CloseIcon = (p: P) => <S {...p}><Path d="M6 6l12 12M18 6L6 18" /></S>;
/** ビジュアライズ：3つの点を線でつなぐ */
export const VisualIcon = (p: P) => (
  <S {...p}><Circle cx={6} cy={7} r={2.5} /><Circle cx={18} cy={7} r={2.5} /><Circle cx={12} cy={18} r={2.5} /><Path d="M8.5 7h7M7.3 9.2l3.5 6.6M16.7 9.2l-3.5 6.6" /></S>
);
/** 問題：丸の中に「？」 */
export const QuizIcon = (p: P) => (
  <S {...p}><Circle cx={12} cy={12} r={9} /><Path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7" /><Path d="M12 17h.01" /></S>
);
export const HomeIcon = (p: P) => <S {...p}><Path d="M3 11l9-7 9 7" /><Path d="M5 10v10h14V10" /></S>;
export const InfraIcon = (p: P) => (
  <S {...p}><Rect x={4} y={3} width={16} height={4} rx={1} /><Rect x={4} y={10} width={16} height={4} rx={1} /><Rect x={4} y={17} width={16} height={4} rx={1} /></S>
);
export const CryptoIcon = (p: P) => <S {...p}><Circle cx={8} cy={14} r={4} /><Path d="M11 11l9-9" /><Path d="M17 5l2 2" /><Path d="M15 7l2 2" /></S>;
export const AttackIcon = (p: P) => <S {...p}><Path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /></S>;
export const GrcIcon = (p: P) => <S {...p}><Path d="M12 3v18" /><Path d="M5 7h14" /><Path d="M5 7l-3 7h6z" /><Path d="M19 7l-3 7h6z" /></S>;
export const PauseIcon = ({ color, size = 14 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}><Rect x={5} y={4} width={5} height={16} rx={1} /><Rect x={14} y={4} width={5} height={16} rx={1} /></Svg>
);
export const PlayIcon = ({ color, size = 14 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}><Path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z" /></Svg>
);
