// Approximate DMRC slabs (August 2025 revision). Distances here are estimates, so verify against DMRC.
const LIMITS = [2, 5, 12, 21, 32];
const WEEKDAY = [11, 21, 32, 43, 54, 64];
const SUNDAY = [11, 11, 21, 32, 43, 54];

export type Ticket = 'token' | 'card' | 'offPeak';

export function estimateFare(km: number, sunday = false): number {
  const slab = LIMITS.findIndex((max) => km <= max);
  return (sunday ? SUNDAY : WEEKDAY)[slab < 0 ? LIMITS.length : slab];
}

/** Smart Card: 10% off, and a further 10% off-peak (Monday to Saturday only). */
export function fareBreakdown(km: number, date = new Date()): Record<Ticket, number> {
  const sunday = date.getDay() === 0;
  const token = estimateFare(km, sunday);
  const round = (n: number) => Math.round(n * 100) / 100;
  return { token, card: round(token * 0.9), offPeak: round(token * (sunday ? 0.9 : 0.8)) };
}

export const rupees = (n: number) => `₹${Number.isInteger(n) ? n : n.toFixed(2)}`;
