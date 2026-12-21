// アイコン：線だけ（太さ1.8・角は丸く）、24×24の枠。絵文字は使わない
import Svg, { Path } from 'react-native-svg';

type P = { color: string; size?: number };
const S = ({ size = 22, color, children }: P & { children: React.ReactNode }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </Svg>
);

export const CloseIcon = (p: P) => <S {...p}><Path d="M6 6l12 12M18 6L6 18" /></S>;
