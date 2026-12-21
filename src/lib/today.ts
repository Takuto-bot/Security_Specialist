// ホームの最初の語は日付で決まる（前回まちがえた語があれば、それ）。そこから、つながる語へ移っていける
import { ELEMENTS, labelOf } from '../data/infra';

const clean = (s: string) => s.replace(/\u200b/g, '');
const ID_BY_LABEL: Record<string, string> = {};
for (const e of Object.values(ELEMENTS)) ID_BY_LABEL[clean(e.label)] = e.id;

export function firstWord(wrong: string[], date = new Date()): string {
  const miss = wrong.find((id) => ELEMENTS[id]);
  if (miss) return miss;
  const ids = Object.keys(ELEMENTS);
  const day = Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 86400000);
  return ids[(day * 7) % ids.length];
}

/** その語とつながる語。用語として持っているものは id 付き（押すとそこへ移る） */
export function neighbors(id: string): { label: string; id?: string }[] {
  const e = ELEMENTS[id];
  const self = clean(e.label);
  const fromLinks = e.links.map((l) =>
    l.type === 'move' ? { label: clean(labelOf(l.to)), id: l.to } : l.type === 'cmp' && l.to ? { label: clean(labelOf(l.to)), id: l.to } : { label: clean(l.label ?? ''), id: (l.type === 'ext' ? l.go.to : undefined) ?? ID_BY_LABEL[clean(l.label ?? '')] },
  );
  const fromRel = [e.rel[0], e.rel[2]].map((t) => ({ label: clean(t), id: ID_BY_LABEL[clean(t)] }));
  const seen = new Set<string>();
  return [...fromRel, ...fromLinks].filter((n) => n.label && n.label !== self && !seen.has(n.label) && seen.add(n.label)).slice(0, 6);
}
