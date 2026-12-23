// ホームの背景に打ち込まれていくコード。用語のデータ（正式名称・関係・つながる語）からコードの形の行を作る。
// 前回まちがえた語から先に流す
import { ELEMENTS, labelOf } from '../data/infra';

export type TokKind = 'kw' | 'id' | 'str' | 'op' | 'cm' | 'term';
export type Tok = { t: string; k: TokKind };
export type Line = Tok[];

const clean = (s: string) => s.replace(/\u200b/g, '');
const ID_BY_LABEL: Record<string, string> = {};
for (const e of Object.values(ELEMENTS)) ID_BY_LABEL[clean(e.label)] = e.id;
const varName = (id: string) => id.replace(/[^a-zA-Z0-9]/g, '_');

/** その語とつながる語（重複なし・自分は除く） */
function neighbors(id: string): string[] {
  const e = ELEMENTS[id];
  const self = clean(e.label);
  const names = [e.rel[0], e.rel[2], ...e.links.map((l) => (l.type === 'move' ? labelOf(l.to) : l.type === 'cmp' && l.to ? labelOf(l.to) : (l.label ?? '')))].map(clean);
  return [...new Set(names)].filter((n) => n && n !== self);
}

/** 1つの語から作る行（2〜3行） */
function linesOf(id: string): Line[] {
  const e = ELEMENTS[id];
  const label = clean(e.label);
  const out: Line[] = [];
  if (e.formal) out.push([{ t: 'const ', k: 'kw' }, { t: varName(id), k: 'id' }, { t: ' = ', k: 'op' }, { t: `"${e.formal[0]}"`, k: 'str' }, { t: ';', k: 'op' }]);
  const [a, verb, b] = e.rel.map(clean);
  out.push([{ t: a, k: 'term' }, { t: ' → ', k: 'op' }, { t: b, k: 'term' }, { t: `  // ${verb}`, k: 'cm' }]);
  const ns = neighbors(id).slice(0, 3);
  if (ns.length >= 2) {
    const toks: Line = [{ t: 'import ', k: 'kw' }, { t: '{ ', k: 'op' }];
    ns.forEach((n, i) => toks.push({ t: n, k: 'term' }, { t: i < ns.length - 1 ? ', ' : ' }', k: 'op' }));
    toks.push({ t: ' from ', k: 'kw' }, { t: `"${label}"`, k: 'str' });
    out.push(toks);
  }
  const ex = e.links.find((l) => (l.type === 'leaf' || l.type === 'term') && l.ex);
  if (ex && (ex.type === 'leaf' || ex.type === 'term')) out.push([{ t: '$ ', k: 'kw' }, { t: ex.ex!, k: 'id' }]);
  return out;
}

const shuffle = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

/** 終わりのない行の流れ。語ごとの間に空行を1つ入れる */
export function makeStream(wrong: string[]): () => Line {
  let queue: Line[] = [];
  let first = true;
  const refill = () => {
    const ids = Object.keys(ELEMENTS);
    const miss = first ? wrong.filter((id) => ELEMENTS[id]) : [];
    first = false;
    const order = [...miss, ...shuffle(ids.filter((id) => !miss.includes(id)))];
    queue = order.flatMap((id) => [...linesOf(id), []]);
  };
  return () => {
    if (!queue.length) refill();
    return queue.shift()!;
  };
}

export const lineText = (l: Line) => l.map((t) => t.t).join('');
