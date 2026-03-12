import AsyncStorage from '@react-native-async-storage/async-storage';

import { DailyTokenUsage } from './types';

const DAILY_USAGE_PREFIX = 'blinkko:token-usage:v1:';

function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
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
