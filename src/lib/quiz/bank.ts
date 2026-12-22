// 問題を作る（企画書 10章）。答えは要素の名前。
// 問題文は今は要素の「一言」（say）を使う。情報設計図の矢印から作る問題文ができたら差し替える。
import { ELEMENTS, ELEMENT_LAYER } from '../../data/infra';
import { layerById } from '../../data/layers';
import type { Question } from './types';
import { shuffle } from './util';

export const QUIZ_COUNT = 10;

/** 答えの書き方を1つに決める（「・」で並んだ名前は代表の1つだけ）。仮の決め方 */
const ANSWER: Record<string, string> = { cookie: 'Cookie', ack: '確認応答', nat: 'NAT', pppoe: 'PPPoE' };
export const answerOf = (id: string) => ANSWER[id] ?? ELEMENTS[id].label.replace(/\u200b/g, '');

export function makeQuestion(id: string): Question {
  const e = ELEMENTS[id];
  const ans = answerOf(id);
  // 一言の中に答えそのものが出てきたら伏せる
  const text = e.say.split(ans).join('〇〇');
  return { id, answer: [...ans], text, layer: layerById(ELEMENT_LAYER[id])!.short, rel: e.rel.map((t) => t.replace(/\u200b/g, '')) as [string, string, string] };
}



/** 前回まちがえた問題を先に、残りはばらばらに選ぶ */
export function pickQuestions(wrong: string[]): Question[] {
  const all = Object.keys(ELEMENTS);
  const first = wrong.filter((id) => ELEMENTS[id]).slice(0, QUIZ_COUNT);
  const rest = shuffle(all.filter((id) => !first.includes(id)));
  return shuffle([...first, ...rest].slice(0, QUIZ_COUNT)).map(makeQuestion);
}
