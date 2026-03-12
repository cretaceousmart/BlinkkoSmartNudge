export type GiZone = 'S' | 'A' | 'B' | 'C' | 'D';
export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';
export type Weather = 'sunny' | 'cloudy' | 'rainy' | 'snowy';
export type BlinkkoPersonality = 'playful' | 'gentle' | 'analytical';
export type OutputLanguage = 'en' | 'zh';
export type GenerationState = 'idle' | 'streaming' | 'success' | 'error';

export interface NudgeContext {
  glowIndex: number;
  giZone: GiZone;
  timeOfDay: TimeOfDay;
  weather: Weather;
  lastSocialHoursAgo: number;
  blinkkoPersonality: BlinkkoPersonality;
  userInterests: string[];
  outputLanguage: OutputLanguage;
}

export interface NudgeResult {
  text: string;
  usageTotalTokens: number;
}

export interface StoredNudgeHistoryItem {
  normalizedText: string;
  summary: string;
}

export interface DailyTokenUsage {
  date: string;
  totalTokens: number;
}

export interface NudgeRequestPayload {
  context: NudgeContext;
  recentHistory: StoredNudgeHistoryItem[];
  rewriteInstruction?: string;
}
