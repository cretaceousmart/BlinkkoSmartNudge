import {
  BlinkkoPersonality,
  GiZone,
  NudgeContext,
  TimeOfDay,
  Weather,
} from './types';

export const TOKEN_SOFT_LIMIT = 8000;
export const TOKEN_HARD_LIMIT = 12000;
export const REQUEST_TIMEOUT_MS = 10_000;
export const MAX_HISTORY_ITEMS = 5;
export const MAX_PROMPT_HISTORY_ITEMS = 3;
export const DEFAULT_MODEL = 'qwen3.5-plus';

export const theme = {
  background: '#fff8f1',
  surface: '#ffffff',
  surfaceMuted: '#fff1e2',
  primary: '#ff7a1a',
  primaryDark: '#ca5b08',
  text: '#2d1a0e',
  textMuted: '#8a6650',
  border: '#f2d3ba',
  danger: '#c24627',
  warning: '#9b5a00',
  info: '#8a6650',
};

export const GI_ZONE_METADATA: Record<
  GiZone,
  { label: string; description: string; color: string; accent: string }
> = {
  S: {
    label: 'Supercharged',
    description: 'Excited, proactive social suggestions',
    color: '#ff6a00',
    accent: '#fff0e1',
  },
  A: {
    label: 'High',
    description: 'Upbeat, encouraging to go out',
    color: '#ff8126',
    accent: '#fff2e4',
  },
  B: {
    label: 'Moderate',
    description: 'Gentle suggestions, no pressure',
    color: '#ff994d',
    accent: '#fff4e8',
  },
  C: {
    label: 'Low',
    description: 'Soft encouragement that respects the user state',
    color: '#ffb26f',
    accent: '#fff6ee',
  },
  D: {
    label: 'Idle',
    description: 'Quiet comfort with minimal nudging',
    color: '#ffd0aa',
    accent: '#fff9f4',
  },
};

export const DEFAULT_CONTEXT: NudgeContext = {
  glowIndex: 35,
  giZone: 'C',
  timeOfDay: 'afternoon',
  weather: 'sunny',
  lastSocialHoursAgo: 48,
  blinkkoPersonality: 'playful',
  userInterests: ['coffee', 'reading', 'hiking'],
  outputLanguage: 'en',
};

export const TIME_OF_DAY_OPTIONS: TimeOfDay[] = [
  'morning',
  'afternoon',
  'evening',
  'night',
];

export const WEATHER_OPTIONS: Weather[] = ['sunny', 'cloudy', 'rainy', 'snowy'];

export const PERSONALITY_OPTIONS: BlinkkoPersonality[] = [
  'playful',
  'gentle',
  'analytical',
];

export const PERSONALITY_LABELS: Record<BlinkkoPersonality, string> = {
  playful: 'Playful',
  gentle: 'Gentle',
  analytical: 'Analytical',
};

export function deriveGiZone(glowIndex: number): GiZone {
  if (glowIndex >= 81) {
    return 'S';
  }

  if (glowIndex >= 61) {
    return 'A';
  }

  if (glowIndex >= 41) {
    return 'B';
  }

  if (glowIndex >= 21) {
    return 'C';
  }

  return 'D';
}

export function clampGlowIndex(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value)));
}
