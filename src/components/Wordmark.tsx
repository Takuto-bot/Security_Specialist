// 名前：INFORMATION_SECURITY を1文字ずつ打ち込み、SECURITY の S・E・C だけを残して
// ほかの文字が詰まって消える。残った3文字が大きくなって SEC になる
import { useEffect, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { useAnim } from './Quiz';
import { C, MONO } from '../theme';

export const APP_NAME = 'INFORMATION_SECURITY';
const CHARS = [...APP_NAME];
const KEEP = new Set([12, 13, 14]); // S E C（SECURITY の頭）
const FS = 13;
const CW = FS * 0.62; // 等幅の1文字の幅
const LH = 18;
const BIG = 3; // 残る文字の大きさ（倍）
const TYPE_MS = 34;
const KW = CW * BIG * 0.86; // 残る文字の幅（大きくしたあと字間を詰める）

export function Wordmark({ still }: { still: boolean }) {
  const [k, setK] = useState(still ? CHARS.length : 0);
  const fold = useAnim(still ? 1 : 0);

  useEffect(() => {
    if (still) return;
    const start = Date.now();
    let anim: Animated.CompositeAnimation | null = null;
    const t = setInterval(() => {
      const v = Math.min(CHARS.length, Math.floor((Date.now() - start) / TYPE_MS) + 1);
      setK(v);
      if (v >= CHARS.length) {
        clearInterval(t);
        anim = Animated.timing(fold, { toValue: 1, duration: 700, delay: 650, easing: Easing.inOut(Easing.cubic), useNativeDriver: false });
        anim.start();
      }
    }, 16);
    return () => {
      clearInterval(t);
      anim?.stop();
    };
  }, [still, fold]);

  return (
    <View accessibilityRole="header" accessibilityLabel={APP_NAME} style={{ flexDirection: 'row', marginLeft: -4, alignItems: 'flex-end', height: LH * BIG }}>
      {CHARS.map((c, i) => {
        const keep = KEEP.has(i);
        return (
          <Animated.View
            key={i}
            style={{
              width: fold.interpolate({ inputRange: [0, 1], outputRange: [CW, keep ? KW : 0] }),
              height: fold.interpolate({ inputRange: [0, 1], outputRange: [LH, keep ? LH * BIG : LH] }),
              opacity: i < k ? (keep ? 1 : fold.interpolate({ inputRange: [0, 0.5], outputRange: [1, 0], extrapolate: 'clamp' })) : 0,
              overflow: 'visible',
              alignItems: 'flex-start',
              justifyContent: 'flex-end',
            }}
          >
            <Animated.View style={{ width: CW, height: LH, transform: keep ? [{ translateX: fold.interpolate({ inputRange: [0, 1], outputRange: [0, (KW - CW) / 2] }) }, { translateY: fold.interpolate({ inputRange: [0, 1], outputRange: [0, (-LH * (BIG - 1)) / 2 + 2] }) }, { scale: fold.interpolate({ inputRange: [0, 1], outputRange: [1, BIG] }) }] : [] }}>
              <Text style={{ fontFamily: MONO, fontSize: FS, lineHeight: LH, width: CW, textAlign: 'center', fontWeight: '700', color: c === '_' ? C.acc : C.ink }}>{c}</Text>
            </Animated.View>
          </Animated.View>
        );
      })}
    </View>
  );
}
