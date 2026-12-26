// Approximate DMRC weekday slabs (August 2025 revision); verify against DMRC.
export function estimateFare(km: number): number {
  const slabs = [[2, 11], [5, 21], [12, 32], [21, 43], [32, 54]];
  return slabs.find(([max]) => km <= max)?.[1] ?? 64;
}
