// ロゴ：白い四角（用語）から └ の線がつながり、シアンのカーソルに届く。カーソルは点滅する
import { useEffect } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { ND, useAnim } from './Quiz';
import { C } from '../theme';

/** 40×40 の格子で描く。assets のアイコン画像もこの形から作った */
export const LOGO = {
  node: { x: 3, y: 3, w: 15, h: 15 },
  wire: 'M10.5 18V30H25',
  cursor: { x: 27, y: 15, w: 8, h: 22 },
} as const;

export function Logo({ size = 40, blink = true }: { size?: number; blink?: boolean }) {
  const v = useAnim(1);
  useEffect(() => {
    if (!blink) return;
    const loop = Animated.loop(Animated.sequence([Animated.delay(600), Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: ND }), Animated.delay(500), Animated.timing(v, { toValue: 1, duration: 0, useNativeDriver: ND })]));
    loop.start();
    return () => loop.stop();
  }, [blink, v]);
  const k = size / 40;
  const { node: n, cursor: c } = LOGO;
  return (
    <View style={{ width: size, height: size }} accessibilityRole="image" accessibilityLabel="ロゴ">
      <Svg width={size} height={size} viewBox="0 0 40 40">
        <Rect x={n.x} y={n.y} width={n.w} height={n.h} fill={C.ink} />
        <Path d={LOGO.wire} stroke={C.ink} strokeWidth={4} fill="none" />
      </Svg>
      <Animated.View style={{ position: 'absolute', left: c.x * k, top: c.y * k, width: c.w * k, height: c.h * k, backgroundColor: C.acc, opacity: v }} />
    </View>
  );
}
