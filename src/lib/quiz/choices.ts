// 次の1文字の候補を作る
import { ELEMENTS } from '../../data/infra';
import { answerOf } from './bank';
import type { Question } from './types';
import { shuffle } from './util';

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
