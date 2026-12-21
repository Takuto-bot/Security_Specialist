// 問題（企画書 10章）。答えは要素の名前。次の1文字を4つの候補から選ぶ。
// 問題文は今は要素の「一言」（say）を使う。情報設計図の矢印から作る問題文ができたら差し替える。
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ELEMENTS, ELEMENT_LAYER } from '../data/infra';
import { layerById } from '../data/layers';

export const QUIZ_COUNT = 10;
const WRONG_KEY = 'quiz.wrong.v1';

/** 答えの書き方を1つに決める（「・」で並んだ名前は代表の1つだけ）。仮の決め方 */
const ANSWER: Record<string, string> = { cookie: 'Cookie', ack: '確認応答', nat: 'NAT', pppoe: 'PPPoE' };
export const answerOf = (id: string) => ANSWER[id] ?? ELEMENTS[id].label.replace(/\u200b/g, '');

export type Question = { id: string; answer: string[]; text: string; layer: string; rel: [string, string, string] };

export function makeQuestion(id: string): Question {
  const e = ELEMENTS[id];
  const ans = answerOf(id);
  // 一言の中に答えそのものが出てきたら伏せる
  const text = e.say.split(ans).join('〇〇');
  return { id, answer: [...ans], text, layer: layerById(ELEMENT_LAYER[id])!.short, rel: e.rel.map((t) => t.replace(/\u200b/g, '')) as [string, string, string] };
}

const shuffle = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

/** 前回まちがえた問題を先に、残りはばらばらに選ぶ */
export function pickQuestions(wrong: string[]): Question[] {
  const all = Object.keys(ELEMENTS);
  const first = wrong.filter((id) => ELEMENTS[id]).slice(0, QUIZ_COUNT);
  const rest = shuffle(all.filter((id) => !first.includes(id)));
  return shuffle([...first, ...rest].slice(0, QUIZ_COUNT)).map(makeQuestion);
}

/* ---------- 候補の文字 ---------- */
type Script = 'kata' | 'hira' | 'kanji' | 'upper' | 'lower' | 'digit' | 'other';
const scriptOf = (c: string): Script =>
  /[\u30A0-\u30FF]/.test(c) ? 'kata' : /[\u3040-\u309F]/.test(c) ? 'hira' : /[\u4E00-\u9FFF]/.test(c) ? 'kanji' : /[A-Z]/.test(c) ? 'upper' : /[a-z]/.test(c) ? 'lower' : /[0-9]/.test(c) ? 'digit' : 'other';
const SPARE: Record<Script, string> = {
  kata: 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワンガギグゲゴザジズゼゾダデドバビブベボパピプペポャュョッー',
  hira: 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもらりるれろわん',
  kanji: '送受信制御応答確認管理無線有線経路転送接続通信番号情報方式',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  digit: '0123456789',
  other: '・ー',
};

/**
 * 正解の文字と、まぎらわしい3文字。まず「ここまで同じ書き出しの別の用語」の次の文字、
 * 次に同じ種類の文字（カタカナならカタカナ）で用語に出てくる文字、足りなければ予備から
 */
export function choicesFor(q: Question, pos: number): string[] {
  const right = q.answer[pos];
  const kind = scriptOf(right);
  const prefix = q.answer.slice(0, pos).join('');
  const others = Object.keys(ELEMENTS).filter((id) => id !== q.id).map(answerOf);
  const near = others.filter((a) => pos > 0 && a.startsWith(prefix) && a.length > pos).map((a) => [...a][pos]);
  const same = others.flatMap((a) => [...a]).filter((c) => scriptOf(c) === kind);
  const pool: string[] = [];
  for (const list of [shuffle(near), shuffle(same), shuffle([...SPARE[kind]])]) {
    for (const c of list) if (c !== right && !pool.includes(c) && scriptOf(c) === kind && pool.length < 3) pool.push(c);
  }
  return shuffle([right, ...pool]);
}

/* ---------- 記録 ---------- */
export async function loadWrong(): Promise<string[]> {
  try {
    const v = await AsyncStorage.getItem(WRONG_KEY);
    return v ? (JSON.parse(v) as string[]) : [];
  } catch {
    return [];
  }
}

/** 今回正解したものは外し、まちがえたものを足す */
export async function saveResult(results: Result[]) {
  const before = await loadWrong();
  const ok = results.filter((r) => r.ok).map((r) => r.id);
  const ng = results.filter((r) => !r.ok).map((r) => r.id);
  const next = [...ng, ...before.filter((id) => !ok.includes(id) && !ng.includes(id))];
  try {
    await AsyncStorage.setItem(WRONG_KEY, JSON.stringify(next));
  } catch {
    // 保存できなくても問題は続けられる
  }
  return next;
}

export type Result = { id: string; ok: boolean };

/** 結果の画面へ渡す（画面をまたぐだけの一時置き場） */
export const lastRun: { results: Result[] | null } = { results: null };
