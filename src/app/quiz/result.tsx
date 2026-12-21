import { Pressable, ScrollView, Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bar, QuizHead, q } from '../../components/Quiz';
import { answerOf, lastRun } from '../../lib/quiz';
import { C } from '../../theme';

// 結果：何問できたか。まちがえた問題を上に並べ、押すとその用語の画面へ
export default function QuizResult() {
  const inset = useSafeAreaInsets();
  const res = lastRun.results;
  if (!res) return <Redirect href="/quiz" />;
  const ok = res.filter((r) => r.ok).length;
  const ng = res.length - ok;
  const list = [...res.filter((r) => !r.ok), ...res.filter((r) => r.ok)];
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: inset.top }}>
      <QuizHead onClose={() => router.dismissTo('/')} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 20, paddingBottom: 24 }}>
        <Text style={q.cap}>結果</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 8 }}>
          <Text style={q.giant}>{ok}</Text>
          <Text style={{ fontSize: 30, lineHeight: 48, fontWeight: '700', color: C.dim, marginLeft: 8 }}>{`/ ${res.length}`}</Text>
        </View>
        <Text style={{ fontSize: 15, lineHeight: 24, color: C.sub, marginTop: 6 }}>{ng > 0 ? `まちがえた${ng}問は、次回先に出す。` : '全問正解。'}</Text>
        <View style={{ marginTop: 28 }}>
          {list.map((r) => (
            <Pressable key={r.id} onPress={() => router.push(`/infra/element/${r.id}`)} accessibilityRole="link" style={({ pressed }) => [q.row, { alignItems: 'center' }, pressed && { backgroundColor: C.face }]}>
              <Text style={{ fontSize: 20, lineHeight: 28, fontWeight: '800', color: r.ok ? C.dim : C.ink }}>{answerOf(r.id)}</Text>
              <Text style={{ fontSize: 15, fontWeight: '700', color: r.ok ? C.faint : C.bad }}>{r.ok ? '○' : '×'}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
      <View style={{ paddingBottom: inset.bottom }}>
        <Bar label="もう10問" onPress={() => router.replace('/quiz/play')} />
        <Bar label="ホームへ" plain onPress={() => router.dismissTo('/')} />
      </View>
    </View>
  );
}
