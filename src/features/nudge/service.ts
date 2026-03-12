import { fetch as expoFetch } from 'expo/fetch';

import {
  DEFAULT_MODEL,
  REQUEST_TIMEOUT_MS,
} from './constants';
import {
  buildReferenceExamples,
  buildSystemPrompt,
  buildUserPrompt,
} from './prompt';
import {
  describeResponseIssue,
  extractTextFromEnvelope,
  parseResponsesSseStream,
  ResponseEnvelope,
  StreamingUnsupportedError,
} from './streaming';
import { NudgeRequestPayload, NudgeResult } from './types';

const DEFAULT_DASHSCOPE_BASE_URL =
  'https://dashscope.aliyuncs.com/api/v2/apps/protocols/compatible-mode/v1';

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
  signal?: AbortSignal;
  onDelta?: (partialText: string) => void;
}

function getApiKey(): string | undefined {
  return process.env.EXPO_PUBLIC_DASHSCOPE_API_KEY?.trim();
}

function getModel(): string {
  return process.env.EXPO_PUBLIC_DASHSCOPE_MODEL?.trim() || DEFAULT_MODEL;
}

function getDashScopeBaseUrl(): string {
  return (
    process.env.EXPO_PUBLIC_DASHSCOPE_BASE_URL?.trim() ||
    DEFAULT_DASHSCOPE_BASE_URL
  ).replace(/\/+$/, '');
}

function getResponsesEndpoint(): string {
  return `${getDashScopeBaseUrl()}/responses`;
}

function buildRequestBody(payload: NudgeRequestPayload, stream: boolean) {
  return {
    model: getModel(),
    stream,
    enable_thinking: false,
    instructions: buildSystemPrompt(payload.context.outputLanguage),
    input: [
      {
        role: 'developer',
        content: buildReferenceExamples(),
      },
      {
        role: 'user',
        content: buildUserPrompt(payload),
      },
    ],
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

function createRequestSignal(externalSignal?: AbortSignal): {
  signal: AbortSignal;
  cleanup: () => void;
} {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  const handleAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', handleAbort, { once: true });

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timeoutId);
      externalSignal?.removeEventListener('abort', handleAbort);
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
    text,
    usageTotalTokens: data.usage?.total_tokens ?? 0,
  };
}

async function requestOnce(
  payload: NudgeRequestPayload,
  options: { signal?: AbortSignal; onDelta?: (partialText: string) => void; stream: boolean },
): Promise<NudgeResult> {
  const apiKey = getApiKey();

  if (!apiKey) {
    throw new ApiError(
      'Missing EXPO_PUBLIC_DASHSCOPE_API_KEY. Add it to .env.local before generating a nudge.',
      { retryable: false },
    );
  }

  const requestSignal = createRequestSignal(options.signal);

  try {
    const response = await expoFetch(getResponsesEndpoint(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        ...(options.stream ? { Accept: 'text/event-stream' } : {}),
      },
      body: JSON.stringify(buildRequestBody(payload, options.stream)),
      signal: requestSignal.signal,
    });

    if (!response.ok) {
      throw new ApiError(await extractErrorMessage(response), {
        status: response.status,
        retryable: isRetryableStatus(response.status),
      });
    }

    return options.stream
      ? parseResponsesSseStream(response, options.onDelta)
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

export function hasConfiguredDashScopeKey(): boolean {
  return Boolean(getApiKey());
}

export async function generateNudge({
  signal,
  onDelta,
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
          signal,
          onDelta: mode.stream ? onDelta : undefined,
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
