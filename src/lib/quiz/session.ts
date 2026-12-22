// 10問を答える流れ。どの問題を出すか、候補、答え合わせ、記録、保存までをここで持つ。
// 時間で進めることや動きは持たない（いつ次へ進むかは画面が advance で決める）
import { useEffect, useRef, useState } from 'react';
import { pickQuestions } from './bank';
import { choicesFor } from './choices';
import { loadWrong, saveResult } from './store';
import type { LogItem, Phase, Question, QuizEvent, QuizSession, Result } from './types';

type State = {
  qs: Question[];
  index: number;
  filled: number;
  choices: string[];
  phase: Phase;
  bad?: string;
  hit?: { i: number; ok: boolean };
  log: LogItem[];
  event: QuizEvent;
};

const INIT: State = { qs: [], index: 0, filled: 0, choices: [], phase: 'loading', log: [], event: { kind: 'none', seq: 0 } };

export function useQuizSession(): QuizSession {
  const [s, setS] = useState<State>(INIT);
  const results = useRef<Result[]>([]);
  // 同じ画面のうちに2回押されても、1回だけ受ける
  const picked = useRef(-1);
  const advanced = useRef(-1);

  useEffect(() => {
    let alive = true;
    loadWrong().then((wrong) => {
      if (!alive) return;
      const qs = pickQuestions(wrong);
      results.current = [];
      setS({ ...INIT, qs, phase: 'answer', choices: choicesFor(qs[0], 0), event: { kind: 'question', seq: 1 } });
    });
    return () => {
      alive = false;
    };
  }, []);

  const q = s.phase === 'loading' || s.phase === 'finished' ? null : s.qs[s.index];
  const ev = (kind: QuizEvent['kind']): QuizEvent => ({ kind, seq: s.event.seq + 1 });

  const pick = (i: number) => {
    if (!q || s.phase !== 'answer' || picked.current === s.event.seq) return;
    picked.current = s.event.seq;
    const c = s.choices[i];
    if (c !== q.answer[s.filled]) {
      results.current.push({ id: q.id, ok: false });
      setS({ ...s, phase: 'wrong', bad: c, hit: { i, ok: false }, event: ev('wrong') });
    } else if (s.filled + 1 === q.answer.length) {
      results.current.push({ id: q.id, ok: true });
      setS({ ...s, filled: s.filled + 1, phase: 'right', hit: { i, ok: true }, event: ev('right') });
    } else {
      setS({ ...s, filled: s.filled + 1, choices: choicesFor(q, s.filled + 1), event: ev('step') });
    }
  };

  const advance = () => {
    if (!q || (s.phase !== 'right' && s.phase !== 'wrong') || advanced.current === s.event.seq) return;
    advanced.current = s.event.seq;
    const ok = s.phase === 'right';
    const log = [...s.log, { q, ok, typed: ok ? undefined : q.answer.slice(0, s.filled).join('') + (s.bad ?? '') }];
    if (s.index + 1 >= s.qs.length) {
      const done = ev('finished');
      saveResult(results.current).finally(() => setS((p) => ({ ...p, log, phase: 'finished', event: done })));
      return;
    }
    const nq = s.qs[s.index + 1];
    setS({ ...s, log, index: s.index + 1, filled: 0, choices: choicesFor(nq, 0), bad: undefined, hit: undefined, phase: 'answer', event: ev('question') });
  };

  return {
    phase: s.phase,
    question: q,
    index: s.index,
    total: s.qs.length,
    filled: s.filled,
    prefix: q ? q.answer.slice(0, s.phase === 'right' ? s.filled - 1 : s.filled).join('') : '',
    choices: s.choices,
    bad: s.bad,
    hit: s.hit,
    log: s.log,
    event: s.event,
    pick,
    advance,
  };
}
