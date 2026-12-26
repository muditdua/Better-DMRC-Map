import type { Edge } from '@/data/types';

export interface Hop { from: string; to: string; edge: Edge }

// A change of line, or of Blue Line branch: Vaishali ↔ Noida means switching trains at Yamuna Bank.
export function isChange(a: Hop, b: Hop): boolean {
  if (a.edge.lineId !== b.edge.lineId) return true;
  const ends = [a.from, b.to];
  if (a.to === 'ashok-park-main' && ends.includes('inderlok') && ends.includes('satguru-ram-singh-marg')) return true;
  if (a.to === 'maujpur-babarpur' && ends.includes('gokulpuri')) return true; // Shiv Vihar branch
  return a.to === 'yamuna-bank' && a.edge.branch !== b.edge.branch && [a.from, b.to].includes('akshardham');
}

// State is (station, line) so that changing line can be penalised.
export function findRoute(edges: Edge[], start: string, end: string, penalty: number): Hop[] | null {
  const adj = new Map<string, Hop[]>();
  for (const edge of edges)
    for (const [from, to] of edge.oneWay ? [[edge.from, edge.to]] : [[edge.from, edge.to], [edge.to, edge.from]]) {
      const list = adj.get(from) ?? [];
      list.push({ from, to, edge });
      adj.set(from, list);
    }
  type State = { at: string; cost: number; path: Hop[] };
  const queue: State[] = [{ at: start, cost: 0, path: [] }];
  const seen = new Set<string>();
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const s = queue.shift()!;
    if (s.at === end) return s.path;
    const prev = s.path.at(-1);
    const key = `${s.at}|${prev?.from}|${prev?.edge.lineId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    for (const hop of adj.get(s.at) ?? []) {
      if (prev && hop.to === prev.from) continue; // no doubling back to dodge a change
      const change = prev && hop.edge.lineId !== 'walk' && isChange(prev, hop) ? penalty : 0;
      queue.push({ at: hop.to, cost: s.cost + hop.edge.timeMinutes + change, path: [...s.path, hop] });
    }
  }
  return null;
}
