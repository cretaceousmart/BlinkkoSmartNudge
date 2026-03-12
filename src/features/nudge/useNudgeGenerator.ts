import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  TOKEN_HARD_LIMIT,
  TOKEN_SOFT_LIMIT,
} from './constants';
import { generateNudge, hasConfiguredDashScopeKey } from './service';
import {
  addDailyTokenUsage,
  appendToHistory,
  clearDailyTokenUsage,
  getDailyTokenUsage,
  getStoredHistory,
  normalizeNudgeText,
} from './storage';
import {
  GenerationState,
  NudgeContext,
  NudgeResult,
  StoredNudgeHistoryItem,
} from './types';

export function useNudgeGenerator() {
  const [isHydrated, setIsHydrated] = useState(false);
  const [generationState, setGenerationState] = useState<GenerationState>('idle');
  const [streamingText, setStreamingText] = useState('');
  const [result, setResult] = useState<NudgeResult | null>(null);
  const [history, setHistory] = useState<StoredNudgeHistoryItem[]>([]);
  const [dailyTokenTotal, setDailyTokenTotal] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    async function loadPersistedState() {
      try {
        const [storedHistory, usage] = await Promise.all([
          getStoredHistory(),
          getDailyTokenUsage(),
        ]);

        setHistory(storedHistory);
        setDailyTokenTotal(usage.totalTokens);
      } catch {
      } finally {
        setIsHydrated(true);
      }
    }

    void loadPersistedState();
  }, []);

  const hasApiKey = hasConfiguredDashScopeKey();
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
        setErrorMessage('Add EXPO_PUBLIC_DASHSCOPE_API_KEY to .env.local to enable generation.');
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

      const runGeneration = async (rewriteInstruction?: string): Promise<NudgeResult> =>
        generateNudge({
          context,
          recentHistory: history.slice(0, 3),
          rewriteInstruction,
          onDelta: (partialText) => setStreamingText(partialText),
        });

      try {
        let firstPass = await runGeneration();
        let usage = await addDailyTokenUsage(firstPass.usageTotalTokens);
        setDailyTokenTotal(usage.totalTokens);

        const duplicate = history.some(
          (item) => item.normalizedText === normalizeNudgeText(firstPass.text),
        );

        if (duplicate) {
          firstPass = await runGeneration(
            'Rewrite the nudge with a noticeably different concrete suggestion and different wording.',
          );
          usage = await addDailyTokenUsage(firstPass.usageTotalTokens);
          setDailyTokenTotal(usage.totalTokens);
        }

        const nextHistory = await appendToHistory(firstPass.text, context.outputLanguage);
        setHistory(nextHistory);
        setResult(firstPass);
        setGenerationState('success');
        setStreamingText(firstPass.text);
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
    [hardLimitReached, hasApiKey, history, isHydrated],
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
  };
}
