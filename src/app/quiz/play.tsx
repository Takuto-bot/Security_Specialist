import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bar, BigWord, Keys, QuizHead, q } from '../../components/Quiz';
import { useFigureWidth } from '../../lib/layout';
import { type Question, type Result, choicesFor, lastRun, loadWrong, pickQuestions, saveResult } from '../../lib/quiz';
import { C } from '../../theme';

type Phase = 'answer' | 'right' | 'wrong';

// 答える：問題文だけを見て、答えの名前を1文字ずつ選ぶ。まちがえたらその場で×、答えと元の矢印を見せる
export default function QuizPlay() {
  const inset = useSafeAreaInsets();
  const w = Math.min(useFigureWidth() + 40, 430);
  const [qs, setQs] = useState<Question[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [pos, setPos] = useState(0);
  const [choices, setChoices] = useState<string[]>([]);
  const [phase, setPhase] = useState<Phase>('answer');
  const [bad, setBad] = useState<string>();
  const results = useRef<Result[]>([]);

  useEffect(() => {
    loadWrong().then((wrong) => {
      const list = pickQuestions(wrong);
      results.current = [];
      setQs(list);
      setChoices(choicesFor(list[0], 0));
    });
  }, []);

  const cur = qs?.[idx];

  const next = () => {
    if (!qs) return;
    if (idx + 1 >= qs.length) {
      lastRun.results = results.current;
      saveResult(results.current).finally(() => router.replace('/quiz/result'));
      return;
    }
    setIdx(idx + 1);
    setPos(0);
    setBad(undefined);
    setPhase('answer');
    setChoices(choicesFor(qs[idx + 1], 0));
  };

  // 正解したら少し見せてから次へ
  useEffect(() => {
    if (phase !== 'right') return;
    const t = setTimeout(next, 900);
    return () => clearTimeout(t);
  });

  if (!cur) return <View style={{ flex: 1, backgroundColor: C.bg }} />;

  const pick = (c: string) => {
    if (phase !== 'answer') return;
    if (c === cur.answer[pos]) {
      if (pos + 1 === cur.answer.length) {
        results.current.push({ id: cur.id, ok: true });
        setPos(pos + 1);
        setPhase('right');
      } else {
        setPos(pos + 1);
        setChoices(choicesFor(cur, pos + 1));
      }
    } else {
      results.current.push({ id: cur.id, ok: false });
      setBad(c);
      setPhase('wrong');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: inset.top, paddingBottom: inset.bottom }}>
      <QuizHead onClose={() => (router.canGoBack() ? router.back() : router.replace('/quiz'))} right={`${idx + 1} / ${qs!.length}`} progress={(idx + (phase === 'answer' ? 0 : 1)) / qs!.length} />
      <View style={{ paddingHorizontal: 24, paddingTop: 28, gap: 10 }}>
        <Text style={q.cap}>{cur.layer}</Text>
        <Text style={{ fontSize: 22, lineHeight: 34, fontWeight: '700', color: C.ink }}>{cur.text}</Text>
        <Text style={[q.rowL, { color: C.faint }]}>これは何？</Text>
      </View>

      <View style={{ flex: 1, justifyContent: 'center' }}>
        <BigWord chars={cur.answer} filled={pos} width={w} state={phase} />
        {phase === 'right' && <Text style={[q.cap, { color: C.acc, paddingHorizontal: 24, marginTop: 6 }]}>正解</Text>}
        {phase === 'wrong' && (
          <View style={{ paddingHorizontal: 24, marginTop: 10, gap: 12 }}>
            <Text style={[q.cap, { color: C.bad }]}>{`×　「${bad}」ではなく「${cur.answer[pos]}」`}</Text>
            <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={{ flex: 1, fontSize: 14, lineHeight: 22, color: C.sub }}>
                {cur.rel[0]}
                <Text style={{ color: C.acc }}>{`  ─ ${cur.rel[1]} →  `}</Text>
                {cur.rel[2]}
              </Text>
              <Pressable onPress={() => router.push(`/infra/element/${cur.id}`)} hitSlop={10} accessibilityRole="link">
                <Text style={{ fontSize: 14, fontWeight: '700', color: C.acc }}>図で見る</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>

      <Keys choices={choices} onPick={pick} disabled={phase !== 'answer'} bad={bad} right={phase === 'wrong' ? cur.answer[pos] : undefined} />
      {phase === 'wrong' && <Bar label={idx + 1 >= qs!.length ? '結果を見る' : '次へ'} onPress={next} />}
    </View>
  );
}
