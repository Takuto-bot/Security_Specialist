// ホームの「今日の一語」。日付で決まる3語（前回まちがえた語があれば、それを先頭に）
import { ELEMENTS, labelOf } from '../data/infra';

const clean = (s: string) => s.replace(/\u200b/g, '');

export function todayWords(wrong: string[], date = new Date()): { id: string; missed: boolean }[] {
  const ids = Object.keys(ELEMENTS);
  const day = Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 86400000);
  const out: { id: string; missed: boolean }[] = [];
  const miss = wrong.find((id) => ELEMENTS[id]);
  if (miss) out.push({ id: miss, missed: true });
  for (let k = 0; out.length < 3 && k < ids.length; k++) {
    const id = ids[(day * 7 + k * 11) % ids.length];
    if (!out.some((o) => o.id === id)) out.push({ id, missed: false });
  }
  return out;
}

/** その語とつながる語（関係マップの矢印の先と、関係の1行）。最大5つ */
export function neighbors(id: string): string[] {
  const e = ELEMENTS[id];
  const self = clean(e.label);
  const fromLinks = e.links.map((l) => clean(l.type === 'move' ? labelOf(l.to) : l.type === 'cmp' ? (l.label ?? (l.to ? labelOf(l.to) : '')) : l.label));
  const list = [clean(e.rel[0]), clean(e.rel[2]), ...fromLinks];
  return [...new Set(list)].filter((t) => t && t !== self).slice(0, 5);
}
