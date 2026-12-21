import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NextIcon, QuizIcon, VisualIcon } from '../components/Icons';
import { OutlineTag, TopBar } from '../components/ui';
import { C, T } from '../theme';

// ホーム：何をするかを選ぶ。ビジュアライズ（図とつながりで覚える）と、問題（中身は未決）
const MODES = [
  { name: 'ビジュアライズ', say: '図とつながりで、仕組みを見て覚える', Icon: VisualIcon, href: '/visual' as const, soon: false },
  { name: '問題', say: 'クイズを解いて、覚えたか確かめる', Icon: QuizIcon, href: '/quiz' as const, soon: true },
];

export default function Home() {
  const inset = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: inset.top }}>
      <TopBar />
      <ScrollView contentContainerStyle={s.body}>
        <Text style={[T.titleL, { color: C.ink }]}>セキスペ つながり</Text>
        <Text style={[T.sub, { color: C.sub }]}>何をする？</Text>
        <View style={{ height: 12 }} />
        {MODES.map((m) => (
          <Pressable key={m.name} onPress={() => router.push(m.href)} style={({ pressed }) => [s.card, pressed && { backgroundColor: C.lift }]} accessibilityRole="button" accessibilityLabel={`${m.name}。${m.say}`}>
            <View style={s.icon}>
              <m.Icon color={C.ink} size={28} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={[T.titleM, { color: C.ink }]}>{m.name}</Text>
                {m.soon && <OutlineTag label="準備中" />}
              </View>
              <Text style={[T.sub, { color: C.sub }]}>{m.say}</Text>
            </View>
            <NextIcon color={C.dim} size={18} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  body: { paddingHorizontal: 20, paddingBottom: 32, gap: 12, maxWidth: 430, width: '100%', alignSelf: 'center' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 112, paddingHorizontal: 18, paddingVertical: 16, backgroundColor: C.face, borderWidth: 1, borderColor: C.line, borderRadius: 16 },
  icon: { width: 56, height: 56, borderRadius: 14, backgroundColor: C.lift, borderWidth: 1, borderColor: C.line2, alignItems: 'center', justifyContent: 'center' },
});
