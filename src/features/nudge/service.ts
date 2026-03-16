import { fetch as expoFetch } from 'expo/fetch';

import {
  DEFAULT_MODEL,
  DEFAULT_REASONING_EFFORT,
  DEFAULT_REASONING_SUMMARY,
  REQUEST_TIMEOUT_MS,
} from './constants';
import {
  buildSystemPrompt,
  buildUserPrompt,
} from './prompt';
import {
  describeResponseIssue,
  extractReasoningSummaryFromEnvelope,
  extractTextFromEnvelope,
  ResponseEnvelope,
  parseResponsesSseStream,
  StreamingUnsupportedError,
} from './streaming';
import { NudgeRequestPayload, NudgeResult } from './types';

const DEFAULT_302AI_BASE_URL = 'https://api.302.ai/v1';

class ApiError extends Error {
  status?: number;
  retryable: boolean;

  constructor(message: string, options?: { status?: number; retryable?: boolean }) {
    super(message);
    this.name = 'ApiError';
    this.status = options?.status;
    this.retryable = options?.retryable ?? false;
  }
}

interface GenerateNudgeArgs extends NudgeRequestPayload {
  onDelta?: (partialText: string) => void;
  onReasoningSummaryDelta?: (partialSummaryText: string) => void;
}

type SupportedReasoningEffort = 'none' | 'low' | 'medium' | 'high' | 'xhigh';
type SupportedReasoningSummary = 'auto' | 'concise' | 'detailed' | 'none';

interface ResponsesRequestBody {
  model: string;
  stream: boolean;
  instructions: string;
  input: string;
  reasoning: {
    effort: SupportedReasoningEffort;
    summary?: SupportedReasoningSummary;
  };
}

const SUPPORTED_REASONING_EFFORTS: SupportedReasoningEffort[] = [
  'none',
  'low',
  'medium',
  'high',
  'xhigh',
];

function getApiKey(): string | undefined {
  return process.env.EXPO_PUBLIC_302AI_API_KEY?.trim();
}

function getModel(): string {
  return process.env.EXPO_PUBLIC_302AI_MODEL?.trim() || DEFAULT_MODEL;
}

function getReasoningEffort(): SupportedReasoningEffort {
  const rawValue = process.env.EXPO_PUBLIC_302AI_REASONING_EFFORT?.trim().toLowerCase();

  if (!rawValue) {
    return DEFAULT_REASONING_EFFORT;
  }

  if (SUPPORTED_REASONING_EFFORTS.includes(rawValue as SupportedReasoningEffort)) {
    return rawValue as SupportedReasoningEffort;
  }

  return DEFAULT_REASONING_EFFORT;
}

function get302AiBaseUrl(): string {
  return (process.env.EXPO_PUBLIC_302AI_BASE_URL?.trim() || DEFAULT_302AI_BASE_URL)
    .replace(/\/+$/, '');
}

function getResponsesEndpoint(): string {
  const baseUrl = get302AiBaseUrl();

  if (baseUrl.endsWith('/responses')) {
    return baseUrl;
  }

  if (baseUrl.endsWith('/v1')) {
    return `${baseUrl}/responses`;
  }

  return `${baseUrl}/v1/responses`;
}

function buildRequestBody(
  payload: NudgeRequestPayload,
  options: {
    model?: string;
    stream: boolean;
  },
): ResponsesRequestBody {
  const thinkingEnabled = payload.thinkingEnabled ?? true;
  const reasoningEffort = thinkingEnabled ? getReasoningEffort() : 'none';
  const reasoning = reasoningEffort === 'none' || DEFAULT_REASONING_SUMMARY === 'none'
    ? {
        effort: reasoningEffort,
      }
    : {
        effort: reasoningEffort,
        summary: DEFAULT_REASONING_SUMMARY,
      };

  return {
    model: options.model ?? DEFAULT_MODEL,
    stream: options.stream,
    instructions: buildSystemPrompt(payload.context),
    input: buildUserPrompt(payload.context),
    reasoning,
  };
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 429 || status >= 500;
}

async function extractErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as {
      error?: {
        message?: string;
      };
    };

    return data.error?.message ?? `Request failed with status ${response.status}.`;
  } catch {
    return `Request failed with status ${response.status}.`;
  }
}

function createRequestSignal(): {
  signal: AbortSignal;
  cleanup: () => void;
} {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timeoutId);
    },
  };
}

async function handleJsonResponse(response: Response): Promise<NudgeResult> {
  const data = (await response.json()) as ResponseEnvelope;
  const text = extractTextFromEnvelope(data);

  if (!text) {
    throw new ApiError(
      describeResponseIssue(data) ?? 'The model returned an empty nudge.',
      { retryable: false },
    );
  }

  return {
    reasoningSummary: extractReasoningSummaryFromEnvelope(data) || undefined,
    text,
    usageTotalTokens: data.usage?.total_tokens ?? 0,
  };
}

async function requestOnce(
  payload: NudgeRequestPayload,
  options: {
    onDelta?: (partialText: string) => void;
    onReasoningSummaryDelta?: (partialSummaryText: string) => void;
    stream: boolean;
  },
): Promise<NudgeResult> {
  const apiKey = getApiKey();

  if (!apiKey) {
    throw new ApiError(
      'Missing EXPO_PUBLIC_302AI_API_KEY. Add it to .env.local before generating a nudge.',
      { retryable: false },
    );
  }

  const requestSignal = createRequestSignal();

  try {
    const response = await expoFetch(getResponsesEndpoint(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        Accept: options.stream ? 'application/json, text/event-stream' : 'application/json',
      },
      body: JSON.stringify(buildRequestBody(payload, {
        model: getModel(),
        stream: options.stream,
      })),
      signal: requestSignal.signal,
    });

    if (!response.ok) {
      throw new ApiError(await extractErrorMessage(response), {
        status: response.status,
        retryable: isRetryableStatus(response.status),
      });
    }

    return options.stream
      ? parseResponsesSseStream(response, options.onDelta, options.onReasoningSummaryDelta)
      : handleJsonResponse(response);
  } finally {
    requestSignal.cleanup();
  }
}

function shouldRetry(error: unknown): boolean {
  if (error instanceof ApiError) {
    return error.retryable;
  }

  return error instanceof TypeError;
}

function mapErrorToUserMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  if (error instanceof Error && error.name === 'AbortError') {
    return 'The request timed out. Please try again.';
  }

  return 'Something went wrong while generating a nudge. Please try again.';
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function hasConfigured302AiKey(): boolean {
  return Boolean(getApiKey());
}

export async function generateNudge({
  onDelta,
  onReasoningSummaryDelta,
  ...payload
}: GenerateNudgeArgs): Promise<NudgeResult> {
  const attempts = [
    { stream: true, retryCount: 1 },
    { stream: false, retryCount: 1 },
  ] as const;

  let lastError: unknown;

  for (const mode of attempts) {
    for (let attempt = 0; attempt <= mode.retryCount; attempt += 1) {
      try {
        return await requestOnce(payload, {
          onDelta: mode.stream ? onDelta : undefined,
          onReasoningSummaryDelta: mode.stream ? onReasoningSummaryDelta : undefined,
          stream: mode.stream,
        });
      } catch (error) {
        lastError = error;

        if (error instanceof ApiError && !mode.stream && !error.retryable) {
          break;
        }

        if (error instanceof StreamingUnsupportedError) {
          break;
        }

        if (!shouldRetry(error) || attempt === mode.retryCount) {
          break;
        }

        await delay(800 * (attempt + 1));
      }
    }
  }

  throw new Error(mapErrorToUserMessage(lastError));
}
