// 問題の画面の部品。囲みを使わず、大きな文字と細い線だけで組む（画面案 5-D「今日の一語」）
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CloseIcon } from './Icons';
import { C } from '../theme';

/** 上の行：左に閉じる、右に何問目か。下に進み具合の細い線 */
export function QuizHead({ onClose, right, progress }: { onClose: () => void; right?: string; progress?: number }) {
  return (
    <View>
      <View style={s.head}>
        <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="閉じる" style={s.close}>
          <CloseIcon color={C.ink} size={22} />
        </Pressable>
        {right ? <Text style={s.count}>{right}</Text> : null}
      </View>
      {progress !== undefined && (
        <View style={s.track}>
          <View style={[s.fill, { width: `${Math.round(progress * 100)}%` }]} />
        </View>
      )}
    </View>
  );
}

/**
 * 答えの大きな文字。入れた文字は白、まだの所は下線だけ（文字の形で答えが分からないよう、下線はみな同じ幅）。
 * reveal のときは残りの文字をシアンで見せる
 */
export function BigWord({ chars, filled, width, state }: { chars: string[]; filled: number; width: number; state: 'answer' | 'right' | 'wrong' }) {
  const fs = Math.min(132, Math.floor((width - 40) / (chars.length * 1.02)));
  const h = Math.round(fs * 1.18);
  return (
    <View style={[s.word, { height: h }]} accessibilityLabel={state === 'answer' ? `${filled}文字目まで入力。全部で${chars.length}文字` : `答えは${chars.join('')}`}>
      {chars.map((c, i) => {
        const shown = i < filled || state !== 'answer';
        if (shown) {
          const color = state === 'right' ? C.acc : i < filled ? C.ink : C.acc;
          return (
            <Text key={i} style={{ fontSize: fs, lineHeight: h, fontWeight: '900', color, letterSpacing: -fs * 0.03 }}>
              {c}
            </Text>
          );
        }
        return <View key={i} style={{ width: fs * 0.7, height: 3, marginHorizontal: fs * 0.05, marginBottom: fs * 0.2, backgroundColor: i === filled ? C.acc : C.line3 }} />;
      })}
    </View>
  );
}

/** 次の1文字の候補。4つを横に並べ、細い線で区切る */
export function Keys({ choices, onPick, right, bad, disabled }: { choices: string[]; onPick: (c: string) => void; right?: string; bad?: string; disabled?: boolean }) {
  return (
    <View style={s.keys}>
      {choices.map((c, i) => {
        const color = bad === c ? C.bad : right === c ? C.acc : disabled ? C.faint : C.ink;
        return (
          <Pressable
            key={`${c}${i}`}
            onPress={() => onPick(c)}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={c}
            style={({ pressed }) => [s.key, i > 0 && s.keyLine, pressed && { backgroundColor: C.face }]}
          >
            <Text style={[s.keyText, { color }]}>{c}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** 画面の幅いっぱいの、角のない帯のボタン */
export function Bar({ label, onPress, plain }: { label: string; onPress: () => void; plain?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [s.bar, plain ? s.barPlain : { backgroundColor: pressed ? C.accPressed : C.acc }, plain && pressed && { backgroundColor: C.face }]}>
      <Text style={[s.barText, { color: plain ? C.ink : C.onAcc }]}>{label}</Text>
    </Pressable>
  );
}

export const q = StyleSheet.create({
  cap: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: C.dim },
  giant: { fontSize: 168, lineHeight: 168, fontWeight: '900', color: C.ink, letterSpacing: -9 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 16, paddingVertical: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line2 },
  rowL: { fontSize: 13, lineHeight: 20, color: C.dim },
  rowR: { fontSize: 15, lineHeight: 22, fontWeight: '600', color: C.ink, flexShrink: 1, textAlign: 'right' },
});

const s = StyleSheet.create({
  head: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  close: { width: 32, height: 32, alignItems: 'flex-start', justifyContent: 'center' },
  count: { fontSize: 13, fontWeight: '600', color: C.sub, fontVariant: ['tabular-nums'] },
  track: { height: 2, backgroundColor: C.line },
  fill: { height: 2, backgroundColor: C.acc },
  word: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 20 },
  keys: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line2 },
  key: { flex: 1, height: 108, alignItems: 'center', justifyContent: 'center' },
  keyLine: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: C.line2 },
  keyText: { fontSize: 40, lineHeight: 48, fontWeight: '800' },
  bar: { height: 64, justifyContent: 'center', paddingHorizontal: 24 },
  barPlain: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line2 },
  barText: { fontSize: 17, fontWeight: '800' },
});
