export const PENALTY = { light: 6, moderate: 15, strong: 40 };
export const DEFAULT_PREFS = {
  crowded: ['rajiv-chowk', 'kashmere-gate'],
  strength: 'moderate' as keyof typeof PENALTY,
  longWalks: ['netaji-subhash-place', 'dhaula-kuan', 'durgabai-deshmukh-south-campus', 'noida-sector-51', 'noida-sector-52'],
  avoidLongWalks: false,
  avoidCrowded: false,
  reducedMotion: false,
  haptics: true,
  wakeLock: false,
  halo: 'standard' as 'standard' | 'thick' | 'extra',
  labelSize: 'default' as 'small' | 'default' | 'large',
  dimming: 'balanced' as 'subtle' | 'balanced' | 'focus',
  home: '',
  work: '',
};
export type Prefs = typeof DEFAULT_PREFS;
