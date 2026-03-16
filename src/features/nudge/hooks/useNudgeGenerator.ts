import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  TOKEN_HARD_LIMIT,
  TOKEN_SOFT_LIMIT,
} from '../constants';
import { generateNudge, hasConfigured302AiKey } from '../service';
import {
  addDailyTokenUsage,
  clearDailyTokenUsage,
  getDailyTokenUsage,
} from '../storage';
import {
  GenerationState,
  NudgeContext,
  NudgeResult,
} from '../types';

export function useNudgeGenerator() {
  const [isHydrated, setIsHydrated] = useState(false);
  const [generationState, setGenerationState] = useState<GenerationState>('idle');
  const [thinkingEnabled, setThinkingEnabled] = useState(true);
  const [streamingText, setStreamingText] = useState('');
  const [result, setResult] = useState<NudgeResult | null>(null);
  const [dailyTokenTotal, setDailyTokenTotal] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    async function loadPersistedState() {
      try {
        const usage = await getDailyTokenUsage();
        setDailyTokenTotal(usage.totalTokens);
      } catch {
      } finally {
        setIsHydrated(true);
      }
    }

    void loadPersistedState();
  }, []);

  const hasApiKey = hasConfigured302AiKey();
  const hardLimitReached = dailyTokenTotal >= TOKEN_HARD_LIMIT;
  const softLimitReached = dailyTokenTotal >= TOKEN_SOFT_LIMIT;

  const displayedText = useMemo(() => {
    if (generationState === 'streaming') {
      return streamingText;
    }

    return result?.text ?? '';
  }, [generationState, result?.text, streamingText]);

  const generate = useCallback(
    async (context: NudgeContext) => {
      if (!isHydrated) {
        return;
      }

      if (!hasApiKey) {
        setGenerationState('error');
        setErrorMessage('Add EXPO_PUBLIC_302AI_API_KEY to .env.local to enable generation.');
        return;
      }

      if (hardLimitReached) {
        setGenerationState('error');
        setErrorMessage('Daily demo budget reached. Generation is disabled until the next local day.');
        return;
      }

      setGenerationState('streaming');
      setStreamingText('');
      setErrorMessage(null);

      try {
        const nextResult = await generateNudge({
          context,
          thinkingEnabled,
          onDelta: (partialText) => setStreamingText(partialText),
        });
        const usage = await addDailyTokenUsage(nextResult.usageTotalTokens);
        setDailyTokenTotal(usage.totalTokens);
        setResult(nextResult);
        setGenerationState('success');
        setStreamingText(nextResult.text);
        setErrorMessage(null);
      } catch (error) {
        setGenerationState('error');
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Something went wrong while generating a nudge. Please try again.',
        );
      }
    },
    [hardLimitReached, hasApiKey, isHydrated, thinkingEnabled],
  );

  const resetDailyUsage = useCallback(async () => {
    const usage = await clearDailyTokenUsage();
    setDailyTokenTotal(usage.totalTokens);

    if (errorMessage?.includes('Daily demo budget')) {
      setErrorMessage(null);
      setGenerationState(result ? 'success' : 'idle');
    }
  }, [errorMessage, result]);

  return {
    dailyTokenTotal,
    displayedText,
    errorMessage,
    generate,
    generationState,
    hardLimitReached,
    isHydrated,
    resetDailyUsage,
    softLimitReached,
    thinkingEnabled,
    toggleThinkingEnabled: () => setThinkingEnabled((current) => !current),
  };
}
