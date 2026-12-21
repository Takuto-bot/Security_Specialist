// 問題の画面の部品。囲みも区切り線も使わず、大きな文字だけで組む（画面案 5-D「今日の一語」）
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { CloseIcon, NextIcon } from './Icons';
import { C } from '../theme';

export const ND = Platform.OS !== 'web';
/** 画面の間ずっと同じ Animated.Value を使う */
export const useAnim = (v = 0) => useState(() => new Animated.Value(v))[0];

/** 上の行：左に閉じる、右に何問目か。下に進み具合の細い線（伸びるときに動く） */
export function QuizHead({ onClose, right, progress }: { onClose: () => void; right?: string; progress?: Animated.Value }) {
  return (
    <View>
      <View style={s.head}>
        <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="閉じる" style={s.close}>
          <CloseIcon color={C.ink} size={22} />
        </Pressable>
        {right ? <Text style={s.count}>{right}</Text> : null}
      </View>
      {progress && (
        <View style={s.track}>
          <Animated.View style={[s.fill, { width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
        </View>
      )}
    </View>
  );
}

/** 現れるときに、少し大きく上から落ちてきて収まる1文字 */
function PopChar({ style, delay = 0, still, children }: { style: StyleProp<TextStyle>; delay?: number; still: boolean; children: string }) {
  const v = useAnim(still ? 1 : 0);
  useEffect(() => {
    if (still) return;
    Animated.sequence([Animated.delay(delay), Animated.spring(v, { toValue: 1, friction: 6, tension: 170, useNativeDriver: ND })]).start();
  }, [v, delay, still]);
  return (
    <Animated.Text
      style={[
        style,
        {
          opacity: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
          transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-28, 0] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [1.5, 1] }) }],
        },
      ]}
    >
      {children}
    </Animated.Text>
  );
}

/**
 * 答えの大きな文字。入れた文字は白、まだの所は下線だけ（文字の形で答えが分からないよう、下線はみな同じ幅）。
 * まちがえたら残りの文字がシアンで順に落ちてくる。正解なら全部シアン
 */
export function BigWord({ chars, filled, width, state, qkey, still, caret }: { chars: string[]; filled: number; width: number; state: 'answer' | 'right' | 'wrong'; qkey: number; still: boolean; caret?: boolean }) {
  const fs = Math.min(132, Math.floor((width - 40) / (chars.length * 1.02)));
  const h = Math.round(fs * 1.18);
  const blink = useAnim(1);
  useEffect(() => {
    if (!caret || still) return blink.setValue(1);
    const loop = Animated.loop(Animated.sequence([Animated.timing(blink, { toValue: 0.15, duration: 520, useNativeDriver: ND }), Animated.timing(blink, { toValue: 1, duration: 520, useNativeDriver: ND })]));
    loop.start();
    return () => loop.stop();
  }, [caret, still, blink]);
  return (
    <View style={[s.word, { height: h }]} accessibilityLabel={state === 'answer' ? `${filled}文字目まで入力。全部で${chars.length}文字` : `答えは${chars.join('')}`}>
      {chars.map((c, i) => {
        const shown = i < filled || state !== 'answer';
        if (!shown) return <Animated.View key={`${qkey}u${i}`} style={{ width: fs * 0.7, height: 3, marginHorizontal: fs * 0.05, marginBottom: fs * 0.2, backgroundColor: i === filled && caret ? C.acc : C.line3, opacity: i === filled && caret ? blink : 1 }} />;
        const color = state === 'right' ? C.acc : i < filled ? C.ink : C.acc;
        return (
          <PopChar key={`${qkey}c${i}`} still={still} delay={i < filled ? 0 : (i - filled) * 70} style={{ fontSize: fs, lineHeight: h, fontWeight: '900', color, letterSpacing: -fs * 0.03 }}>
            {c}
          </PopChar>
        );
      })}
    </View>
  );
}

/** 次の1文字の候補。枠も線もなく、4つの文字だけを答えの近くに浮かせる。v は1つずつの出入り（0〜1） */
export function Keys({ choices, onPick, right, bad, disabled, vs }: { choices: string[]; onPick: (c: string) => void; right?: string; bad?: string; disabled?: boolean; vs: Animated.Value[] }) {
  return (
    <View style={s.keys}>
      {choices.map((c, i) => {
        const color = bad === c ? C.bad : right === c ? C.acc : disabled ? C.line3 : C.ink;
        const v = vs[i];
        return (
          <Animated.View key={i} style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [26, 0] }) }] }}>
            <Pressable onPress={() => onPick(c)} disabled={disabled} accessibilityRole="button" accessibilityLabel={c} hitSlop={10} style={({ pressed }) => [s.key, pressed && { transform: [{ scale: 0.86 }], opacity: 0.6 }]}>
              <Text style={[s.keyText, { color }]}>{c}</Text>
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
}

/** 丸いシアンのボタン（次へ・もう一度） */
export function GoButton({ onPress, label, size = 64 }: { onPress: () => void; label: string; size?: number }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? C.accPressed : C.acc }, pressed && { transform: [{ scale: 0.94 }] }]}>
      <NextIcon color={C.onAcc} size={size * 0.38} />
    </Pressable>
  );
}

export const EASE = Easing.out(Easing.cubic);

export const q = StyleSheet.create({
  cap: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: C.dim },
  giant: { fontSize: 168, lineHeight: 168, fontWeight: '900', color: C.ink, letterSpacing: -9 },
});

const s = StyleSheet.create({
  head: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  close: { width: 32, height: 32, alignItems: 'flex-start', justifyContent: 'center' },
  count: { fontSize: 13, fontWeight: '600', color: C.sub, fontVariant: ['tabular-nums'] },
  track: { height: 2, backgroundColor: C.line },
  fill: { height: 2, backgroundColor: C.acc },
  word: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 20 },
  keys: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 28 },
  key: { width: 64, height: 72, alignItems: 'center', justifyContent: 'center' },
  keyText: { fontSize: 44, lineHeight: 52, fontWeight: '800' },
});
