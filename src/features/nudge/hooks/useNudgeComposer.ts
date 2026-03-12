import { useState } from 'react';

import {
  clampGlowIndex,
  DEFAULT_CONTEXT,
  deriveGiZone,
} from '../constants';
import {
  BlinkkoPersonality,
  NudgeContext,
  OutputLanguage,
  TimeOfDay,
  Weather,
} from '../types';

function parseInterestsInput(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseLastSocialHours(value: string): number {
  const digitsOnly = value.replace(/[^\d]/g, '');

  if (!digitsOnly) {
    return 0;
  }

  const parsed = Number(digitsOnly);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function useNudgeComposer(initialContext: NudgeContext = DEFAULT_CONTEXT) {
  const [context, setContext] = useState<NudgeContext>(initialContext);
  const [interestsValue, setInterestsValue] = useState(initialContext.userInterests.join(', '));

  const updateContext = (patch: Partial<NudgeContext>) => {
    setContext((current) => {
      const next = { ...current, ...patch };

      if (patch.glowIndex !== undefined) {
        next.glowIndex = clampGlowIndex(patch.glowIndex);
        next.giZone = deriveGiZone(next.glowIndex);
      }

      return next;
    });
  };

  const setGlowIndex = (value: number) => updateContext({ glowIndex: value });
  const setTimeOfDay = (value: TimeOfDay) => updateContext({ timeOfDay: value });
  const setWeather = (value: Weather) => updateContext({ weather: value });
  const setPersonality = (value: BlinkkoPersonality) =>
    updateContext({ blinkkoPersonality: value });
  const setOutputLanguage = (value: OutputLanguage) => updateContext({ outputLanguage: value });
  const setLastSocialHours = (value: string) =>
    updateContext({ lastSocialHoursAgo: parseLastSocialHours(value) });

  const setInterests = (value: string) => {
    setInterestsValue(value);
    updateContext({ userInterests: parseInterestsInput(value) });
  };

  return {
    context,
    interestsValue,
    setGlowIndex,
    setInterests,
    setLastSocialHours,
    setOutputLanguage,
    setPersonality,
    setTimeOfDay,
    setWeather,
  };
}
