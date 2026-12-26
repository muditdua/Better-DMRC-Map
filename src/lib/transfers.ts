// Walking time when changing trains. These are estimates, not surveyed timings.
const LONG: Record<string, { minutes: number; note: string }> = {
  'netaji-subhash-place': { minutes: 5, note: 'long walkway between platforms' },
  'rajiv-chowk': { minutes: 3, note: 'very crowded at peak hours' },
};
// Stations joined by a walk edge; its time is in edges.ts.
export const LONG_WALKS = new Set(['dhaula-kuan', 'durgabai-deshmukh-south-campus', 'noida-sector-51', 'noida-sector-52']);
export const CROWDED = new Set(['rajiv-chowk', 'kashmere-gate']);
export const WAIT_MINUTES = 3;

export const transferAt = (id: string) => LONG[id] ?? { minutes: 2, note: '' };
