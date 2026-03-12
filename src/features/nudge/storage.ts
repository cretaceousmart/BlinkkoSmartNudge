import AsyncStorage from '@react-native-async-storage/async-storage';

import { MAX_HISTORY_ITEMS } from './constants';
import { DailyTokenUsage, OutputLanguage, StoredNudgeHistoryItem } from './types';

const HISTORY_STORAGE_KEY = 'blinkko:nudge-history:v1';
const DAILY_USAGE_PREFIX = 'blinkko:token-usage:v1:';

function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function normalizeNudgeText(text: string): string {
  return text.replace(/\s+/g, ' ').replace(/[^\p{L}\p{N}\s]/gu, '').trim().toLowerCase();
}

export function summarizeNudge(text: string, language: OutputLanguage): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  const maxLength = language === 'zh' ? 48 : 96;

  return normalized.length <= maxLength
    ? normalized
    : `${normalized.slice(0, maxLength).trim()}...`;
}

export async function getStoredHistory(): Promise<StoredNudgeHistoryItem[]> {
  const raw = await AsyncStorage.getItem(HISTORY_STORAGE_KEY);

  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as StoredNudgeHistoryItem[];

    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function appendToHistory(
  text: string,
  language: OutputLanguage,
): Promise<StoredNudgeHistoryItem[]> {
  const existing = await getStoredHistory();

  const nextItem: StoredNudgeHistoryItem = {
    normalizedText: normalizeNudgeText(text),
    summary: summarizeNudge(text, language),
  };

  const nextHistory = [nextItem, ...existing].slice(0, MAX_HISTORY_ITEMS);
  await AsyncStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(nextHistory));

  return nextHistory;
}

export async function getDailyTokenUsage(date = new Date()): Promise<DailyTokenUsage> {
  const key = `${DAILY_USAGE_PREFIX}${getLocalDateKey(date)}`;
  const raw = await AsyncStorage.getItem(key);

  if (!raw) {
    return {
      date: getLocalDateKey(date),
      totalTokens: 0,
    };
  }

  try {
    const parsed = JSON.parse(raw) as DailyTokenUsage;

    return parsed?.date && typeof parsed.totalTokens === 'number'
      ? parsed
      : { date: getLocalDateKey(date), totalTokens: 0 };
  } catch {
    return {
      date: getLocalDateKey(date),
      totalTokens: 0,
    };
  }
}

export async function addDailyTokenUsage(tokens: number, date = new Date()): Promise<DailyTokenUsage> {
  const current = await getDailyTokenUsage(date);
  const nextUsage: DailyTokenUsage = {
    date: current.date,
    totalTokens: current.totalTokens + Math.max(0, Math.round(tokens)),
  };

  await AsyncStorage.setItem(
    `${DAILY_USAGE_PREFIX}${nextUsage.date}`,
    JSON.stringify(nextUsage),
  );

  return nextUsage;
}

export async function clearDailyTokenUsage(date = new Date()): Promise<DailyTokenUsage> {
  const nextUsage: DailyTokenUsage = {
    date: getLocalDateKey(date),
    totalTokens: 0,
  };

  await AsyncStorage.setItem(
    `${DAILY_USAGE_PREFIX}${nextUsage.date}`,
    JSON.stringify(nextUsage),
  );

  return nextUsage;
}
