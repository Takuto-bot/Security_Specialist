// 問題を作る（企画書 10章）。問題文は単語の説明、答えはその単語。答えは技術の用語（略語・規格・仕組みの名前）に絞る。
// 説明は、関係マップの要素の「一言」（say）、要素の中の用語（leaf / term / crypto）の説明、
// 関係マップに出てこないセキュリティの用語（data/terms）から取る。
import { ELEMENTS, ELEMENT_LAYER } from '../../data/infra';
import { layerById } from '../../data/layers';
import { SYLLABUS } from '../../data/syllabus';
import { TERMS } from '../../data/terms';
import type { Question } from './types';
import { shuffle } from './util';

export const QUIZ_COUNT = 10;

const clean = (s: string) => s.replace(/\u200b/g, '');

/** 要素の答えの書き方を1つに決める（「・」で並んだ名前は代表の1つだけ）。仮の決め方 */
const ANSWER: Record<string, string> = { cookie: 'Cookie', ack: '確認応答', nat: 'NAT', pppoe: 'PPPoE' };
export const answerOf = (id: string) => ANSWER[id] ?? clean(ELEMENTS[id].label);

/** 用語の答えの書き方を変えるもの（画面の見出しと、覚える単語が違うとき） */
const TERM_ANSWER: Record<string, string> = { メーカー番号: 'OUI' };
/**
 * 単語の説明になっていない用語は出さない：
 * いくつかの単語をまとめたもの、一覧、単語ではない見出し、その単語ではなく中の一部を説明しているもの
 */
const TERM_SKIP = new Set([
  'URL', 'メールアドレス', '振り分け方式', 'Aレコード・MXレコード', '一緒に配るもの', 'ずれると困ること', 'Cookieの属性', '用途',
  'SYN・ACK・FIN', 'シーケンス番号・確認応答番号', 'ユニキャスト・マルチキャスト', '128ビットの書き方', 'プライベート・グローバル', '到達不能', 'ケーブル規格',
  'S/MIME・SMTP-AUTH', 'WPA2・WPA3・802.1X', 'PPPの認証', 'TLS 1.3',
]);
/** 技術の用語ではない、ふつうの言葉。答えにしない */
const GENERIC = new Set([
  'メッセージ', 'メソッド', 'ステータスコード', 'ヘッダ', 'メール', 'キャッシュ', 'セッション維持', 'リース期間', 'ドメイン名', 'ポート番号',
  'セグメント', 'フラグ', 'コネクション管理', 'コネクション型', '確認応答', 'タイムアウト', 'IPパケット', 'プロトコル番号', 'ルーティング', '経路表',
  'フレーム', '無線LAN', '無線AP',
]);

/** 説明の中に答えそのものが出てきたら伏せる */
const ask = (id: string, answer: string, say: string, field: string): Question => ({ id, answer: [...answer], text: say.split(answer).join('〇〇'), field });

function build(): Question[] {
  const out: Question[] = [];
  for (const e of Object.values(ELEMENTS)) {
    const field = layerById(ELEMENT_LAYER[e.id])!.short;
    out.push(ask(e.id, answerOf(e.id), e.say, field));
    for (const l of e.links) {
      if (l.type !== 'leaf' && l.type !== 'term' && l.type !== 'crypto') continue;
      const label = clean(l.label);
      if (TERM_SKIP.has(label)) continue;
      // 暗号の用語は、説明の終わりの案内（「Crypto & Identity で扱う。」）を外す
      const say = clean(l.say).replace(/\s*Crypto & Identity で扱う。$/, '');
      out.push(ask(`${e.id}:${label}`, TERM_ANSWER[label] ?? label, say, l.type === 'crypto' ? '暗号・認証' : field));
    }
  }
  for (const t of TERMS) out.push(ask(`term:${t.id}`, t.answer, t.say, t.field));
  for (const t of SYLLABUS) out.push(ask(`syl:${t.id}`, t.answer, t.say, t.field));
  return out.filter((q) => !GENERIC.has(q.answer.join('')));
}

/**
 * 答えの長さの上限。今の画面では12文字の答えの候補の行が切れるので、画面が直るまで11文字までにしておく
 *（外しているもの：ブロードキャストアドレス、ブロードキャストドメイン）
 */
const MAX_LEN = 11;

/** Webページ（site/）の答えの長さの上限。ページの答えの行は文字を小さくして16文字まで入る */
export const WEB_MAX_LEN = 16;

const ALL = build();
/** 出せる問題のすべて。同じ単語に説明が2つあれば、問題も2つ */
export const BANK: Question[] = ALL.filter((q) => q.answer.length <= MAX_LEN);
/** 答えになる単語のすべて（候補のまぎらわしい文字を探すのに使う） */
export const ANSWERS: string[] = [...new Set(BANK.map((q) => q.answer.join('')))];
/** Webページで出す問題（答えは WEB_MAX_LEN 文字まで）と、その答えのすべて */
export const WEB_BANK: Question[] = ALL.filter((q) => q.answer.length <= WEB_MAX_LEN);
export const WEB_ANSWERS: string[] = [...new Set(WEB_BANK.map((q) => q.answer.join('')))];

/** 前回まちがえた問題を先に、残りはばらばらに選ぶ。1回の10問に同じ単語は2度出さない */
export function pickQuestions(wrong: string[]): Question[] {
  const byId = new Map(BANK.map((q) => [q.id, q]));
  const first = wrong.map((id) => byId.get(id)).filter((q): q is Question => !!q);
  const picked: Question[] = [];
  const used = new Set<string>();
  for (const q of [...first, ...shuffle(BANK)]) {
    const a = q.answer.join('');
    if (used.has(a)) continue;
    used.add(a);
    picked.push(q);
    if (picked.length === QUIZ_COUNT) break;
  }
  return shuffle(picked);
}
