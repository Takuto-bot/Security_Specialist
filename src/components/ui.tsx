// 画面の共通部品（企画書 7.6）
import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { C, KIND, MONO, T, type KindId } from '../theme';
import type { Compare } from '../data/types';
import { BackIcon, CloseIcon, SearchIcon } from './Icons';
import { useToast } from './Toast';

/** 左上に戻る、右上に検索 */
export function TopBar({ onBack }: { onBack?: () => void }) {
  const toast = useToast();
  return (
    <View style={s.top}>
      {onBack ? (
        <Pressable accessibilityRole="button" accessibilityLabel="戻る" onPress={onBack} style={s.ib} hitSlop={4}>
          <BackIcon color={C.ink} />
        </Pressable>
      ) : (
        <View style={s.ib} />
      )}
      <Pressable accessibilityRole="button" accessibilityLabel="検索" onPress={() => toast('検索はまだない')} style={s.ib} hitSlop={4}>
        <SearchIcon color={C.ink} />
      </Pressable>
    </View>
  );
}

export type Crumb = { label: string; onPress?: () => void };
/** パンくず：前の所はグレー（押すと戻る）、今いる所だけシアン。深くなったら頭を「…」にまとめる */
export function Crumbs({ items }: { items: Crumb[] }) {
  const shown: Crumb[] = items.length > 4 ? [{ label: '…' }, ...items.slice(-3)] : items;
  return (
    <View style={s.crumbs} accessibilityRole="header" accessibilityLabel={`現在地：${items.map((i) => i.label).join('、')}`}>
      {shown.map((c, i) => {
        const last = i === shown.length - 1;
        return (
          <View key={i} style={s.crumbItem}>
            {i > 0 && <Text style={s.crumbSep}>›</Text>}
            {last ? (
              <Text style={[s.crumb, { color: C.acc, fontWeight: '600' }]}>{c.label}</Text>
            ) : c.onPress ? (
              <Pressable onPress={c.onPress} hitSlop={8}><Text style={s.crumb}>{c.label}</Text></Pressable>
            ) : (
              <Text style={s.crumb}>{c.label}</Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

/** 種類タグ：意味の色の点＋名前。塗りの面は使わない */
export function KindTag({ kind }: { kind: KindId }) {
  const k = KIND[kind];
  return (
    <View style={s.kindTag}>
      <View style={[s.dot, { backgroundColor: k.color }]} />
      <Text style={s.kindText}>{k.name}</Text>
    </View>
  );
}
/** 補助タグ：線の枠だけ */
export function OutlineTag({ label, color = C.sub, border = C.line2 }: { label: string; color?: string; border?: string }) {
  return (
    <View style={[s.outTag, { borderColor: border }]}>
      <Text style={[T.caption, { color }]}>{label}</Text>
    </View>
  );
}

/** 正式名称（英語・日本語） */
export function Formal({ v }: { v?: [string, string] }) {
  if (!v) return null;
  return (
    <View style={{ gap: 1 }}>
      <Text style={s.formalEn}>{v[0]}</Text>
      <Text style={s.formalJa}>{v[1]}</Text>
    </View>
  );
}

/** 主ボタン：シアンで塗り、黒文字（1画面に1つまで） */
export function PrimaryButton({ label, sub, onPress, height = 52, style }: { label: string; sub?: string; onPress: () => void; height?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.pri, { height, backgroundColor: pressed ? C.accPressed : C.acc }, style]}>
      <Text style={s.priText}>{label}</Text>
      {sub && <Text style={s.priSub}>{sub}</Text>}
    </Pressable>
  );
}
/** 副ボタン：シアンの枠 */
export function SecondaryButton({ label, onPress, icon, style }: { label: string; onPress: () => void; icon?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.sec, pressed && { borderColor: C.accPressed }, style]}>
      {icon}
      <Text style={s.secText}>{label}</Text>
    </Pressable>
  );
}

/** シート：下から出る。画面の移動はしない。上に持ち手と閉じるボタン */
export function Sheet({ title, tag, onClose, children }: { title: string; tag?: React.ReactNode; onClose: () => void; children: React.ReactNode }) {
  // 描くたびに作り直さないよう、最初の1回だけ作る
  const [y] = useState(() => new Animated.Value(24));
  const [o] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const nd = Platform.OS !== 'web';
    Animated.parallel([
      Animated.timing(y, { toValue: 0, duration: 240, useNativeDriver: nd }),
      Animated.timing(o, { toValue: 1, duration: 240, useNativeDriver: nd }),
    ]).start();
  }, [title, y, o]);
  return (
    <Animated.View accessibilityViewIsModal={false} accessibilityLabel={title} style={[s.sheet, { transform: [{ translateY: y }], opacity: o }]}>
      <View style={s.grab} />
      <View style={s.sheetHead}>
        <Text style={[T.titleM, { color: C.ink, flexShrink: 1 }]}>{title}</Text>
        {tag}
        <View style={{ flex: 1 }} />
        <Pressable accessibilityRole="button" accessibilityLabel="閉じる" onPress={onClose} style={s.close} hitSlop={6}>
          <CloseIcon color={C.sub} size={18} />
        </Pressable>
      </View>
      {children}
    </Animated.View>
  );
}

/** 比較表。違いが大きい行は白の太字と点 */
export function CompareTable({ cmp }: { cmp: Compare }) {
  return (
    <View>
      <View style={s.tr}>
        {cmp.cols.map((c, i) => (
          <Text key={i} style={[s.th, i === 0 ? s.c0 : s.cn]}>{c}</Text>
        ))}
      </View>
      {cmp.rows.map((r, ri) => (
        <View key={ri} style={[s.tr, s.trLine]}>
          <View style={[s.c0, { flexDirection: 'row', gap: 6 }]}>
            {r.d && <View style={s.diffDot} />}
            <Text style={[s.rowHead, { flexShrink: 1 }]}>{r.c[0]}</Text>
          </View>
          {r.c.slice(1).map((x, i) => (
            <Text key={i} style={[s.cn, s.td, r.d ? s.tdDiff : null]}>{x}</Text>
          ))}
        </View>
      ))}
    </View>
  );
}

export function Mono({ children }: { children: React.ReactNode }) {
  return (
    <View style={s.mono}>
      <Text style={s.monoText}>{children}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, paddingHorizontal: 8 },
  ib: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  crumbs: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  crumbItem: { flexDirection: 'row', alignItems: 'center' },
  crumb: { fontSize: 13, lineHeight: 18, color: C.sub },
  crumbSep: { fontSize: 13, lineHeight: 18, color: C.line3, marginHorizontal: 6 },
  kindTag: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 3, paddingHorizontal: 9, borderRadius: 999, backgroundColor: C.bg, borderWidth: 1, borderColor: C.line },
  dot: { width: 7, height: 7, borderRadius: 999 },
  kindText: { ...T.caption, color: C.ink },
  outTag: { paddingVertical: 2, paddingHorizontal: 9, borderRadius: 999, borderWidth: 1 },
  formalEn: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: C.formal },
  formalJa: { fontSize: 12, lineHeight: 16, color: C.sub },
  pri: { borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  priText: { fontSize: 15, fontWeight: '700', color: C.onAcc },
  priSub: { fontSize: 12, fontWeight: '600', color: C.onAcc },
  sec: { height: 44, borderRadius: 12, borderWidth: 1.5, borderColor: C.acc, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 14 },
  secText: { fontSize: 14, fontWeight: '700', color: C.acc },
  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '75%', backgroundColor: C.lift, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingTop: 8, paddingHorizontal: 20, paddingBottom: 20, gap: 12,
    shadowColor: '#000', shadowOpacity: 0.7, shadowRadius: 32, shadowOffset: { width: 0, height: -12 }, elevation: 24,
  },
  grab: { alignSelf: 'center', width: 36, height: 4, borderRadius: 999, backgroundColor: C.line3 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  close: { width: 44, height: 44, marginRight: -12, alignItems: 'center', justifyContent: 'center' },
  tr: { flexDirection: 'row', gap: 8, paddingVertical: 10 },
  trLine: { borderTopWidth: 1, borderTopColor: C.line },
  th: { ...T.caption, color: C.sub },
  c0: { width: 84 },
  cn: { flex: 1 },
  rowHead: { fontSize: 13, lineHeight: 20, fontWeight: '600', color: C.sub },
  td: { fontSize: 13, lineHeight: 20, color: C.sub },
  tdDiff: { color: C.ink, fontWeight: '600' },
  diffDot: { width: 6, height: 6, borderRadius: 99, backgroundColor: C.ink, marginTop: 7 },
  mono: { backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12 },
  monoText: { fontFamily: MONO, fontSize: 13, lineHeight: 20, fontWeight: '600', color: C.formal },
});
