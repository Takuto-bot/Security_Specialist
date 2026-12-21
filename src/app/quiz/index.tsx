import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bar, QuizHead, q } from '../../components/Quiz';
import { ELEMENTS } from '../../data/infra';
import { QUIZ_COUNT, loadWrong } from '../../lib/quiz';
import { C } from '../../theme';

const home = () => (router.canGoBack() ? router.back() : router.replace('/'));

// 始める前：何問・どこから・前回まちがえた分を見せて始める
export default function QuizStart() {
  const inset = useSafeAreaInsets();
  const [wrong, setWrong] = useState(0);
  useFocusEffect(
    useCallback(() => {
      loadWrong().then((w) => setWrong(w.length));
    }, []),
  );
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: inset.top }}>
      <QuizHead onClose={home} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 20, paddingBottom: 24 }}>
        <Text style={q.cap}>問題</Text>
        <Text style={[q.giant, { marginTop: 8 }]}>{QUIZ_COUNT}</Text>
        <Text style={{ fontSize: 30, lineHeight: 40, fontWeight: '800', color: C.ink, marginTop: 4 }}>問、思い出す。</Text>
        <View style={{ marginTop: 40 }}>
          <View style={q.row}>
            <Text style={q.rowL}>出るところ</Text>
            <Text style={q.rowR}>{`Infra・4層の${Object.keys(ELEMENTS).length}語`}</Text>
          </View>
          <View style={q.row}>
            <Text style={q.rowL}>答え方</Text>
            <Text style={q.rowR}>次の1文字を、4つから選ぶ</Text>
          </View>
          <View style={q.row}>
            <Text style={q.rowL}>前回まちがえた</Text>
            <Text style={[q.rowR, wrong > 0 && { color: C.acc }]}>{wrong > 0 ? `${Math.min(wrong, QUIZ_COUNT)}問を先に出す` : 'なし'}</Text>
          </View>
        </View>
        <Text style={[q.rowL, { marginTop: 16 }]}>Crypto・Attack・GRC は、情報設計図ができたら加わる。</Text>
      </ScrollView>
      <View style={{ paddingBottom: inset.bottom, backgroundColor: C.acc }}>
        <Bar label="はじめる" onPress={() => router.push('/quiz/play')} />
      </View>
    </View>
  );
}
