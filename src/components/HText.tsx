import { G, Text as SText, type TextProps } from 'react-native-svg';

/** 縁取りつきの文字（線の上に置く関係名など）。react-native-svg は paint-order が使えないので2枚重ねる */
export function HText({ halo, haloWidth = 6, children, ...p }: TextProps & { halo: string; haloWidth?: number; children: string }) {
  return (
    <G>
      <SText {...p} fill={halo} stroke={halo} strokeWidth={haloWidth} strokeLinejoin="round">{children}</SText>
      <SText {...p}>{children}</SText>
    </G>
  );
}
