import { lines } from '@/data/lines';
import { isChange, transferMinutes, type Hop } from './dijkstra';

const SEPARATE = ['airport', 'aqua', 'rapid'];

export function tripStats(route: Hop[]) {
  const legs: Hop[][] = [];
  for (const h of route) {
    const leg = legs.at(-1);
    if (leg && !isChange(leg.at(-1)!, h)) leg.push(h); else legs.push([h]);
  }
  const rides = legs.filter((leg) => leg[0].edge.lineId !== 'walk');
  return {
    legs,
    minutes: Math.round(route.reduce((t, h, i) => t + h.edge.timeMinutes + transferMinutes(route[i - 1], h), 0)),
    // DMRC distance only: walks are free, other operators ticket separately.
    km: route.filter((h) => ![...SEPARATE, 'walk'].includes(h.edge.lineId)).reduce((t, h) => t + h.edge.distanceKm, 0),
    changes: rides.slice(1).map((leg) => leg[0].from),
    separate: SEPARATE.filter((id) => route.some((h) => h.edge.lineId === id)).map((id) => lines.find((l) => l.id === id)!.name),
  };
}

export const changeCount = (n: number) => `${n} change${n === 1 ? '' : 's'}`;

export function summaryText(from: string, to: string, stats: ReturnType<typeof tripStats>, fare: { token: number; card: number } | null, name: (id: string) => string) {
  const price = fare ? ` | ₹${fare.token} (₹${Number.isInteger(fare.card) ? fare.card : fare.card.toFixed(2)} Smart Card)` : '';
  const via = stats.changes.length ? ` (${stats.changes.map(name).join(', ')})` : '';
  const extra = stats.separate.length ? ` | + separate ticket: ${stats.separate.join(', ')}` : '';
  return `${name(from)} → ${name(to)} | ~${stats.minutes} min${price} | ${changeCount(stats.changes.length)}${via}${extra}`;
}
