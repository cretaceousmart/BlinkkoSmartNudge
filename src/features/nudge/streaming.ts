import { NudgeResult } from './types';

export interface ResponseEnvelope {
  output_text?: string;
  model?: string;
  status?: string;
  error?: {
    message?: string;
  } | null;
  incomplete_details?: {
    reason?: string;
  } | null;
  usage?: {
    total_tokens?: number;
  };
  output?: Array<{
    status?: string;
    role?: string;
    type?: string;
    content?: Array<{
      type?: string;
      text?: string;
      refusal?: string;
    }>;
  }>;
}

interface ResponsesApiErrorEvent {
  type?: 'error';
  error?: {
    message?: string;
  };
}

interface ResponsesApiOutputTextDeltaEvent {
  type: 'response.output_text.delta';
  delta?: string;
}

interface ResponsesApiOutputTextDoneEvent {
  type: 'response.output_text.done';
  text?: string;
}

interface ResponsesApiResponseCompletedEvent {
  type: 'response.completed';
  response?: ResponseEnvelope;
}

interface ResponsesApiResponseDoneEvent {
  type: 'response.done';
  response?: ResponseEnvelope;
}

interface ResponsesApiResponseFailedEvent {
  type: 'response.failed';
  response?: ResponseEnvelope;
}

interface ResponsesApiResponseIncompleteEvent {
  type: 'response.incomplete';
  response?: ResponseEnvelope;
}

interface ResponsesApiContentPartDoneEvent {
  type: 'response.content_part.done';
  part?: {
    type?: string;
    text?: string;
    refusal?: string;
  };
}

interface ResponsesApiRefusalDeltaEvent {
  type: 'response.refusal.delta';
  delta?: string;
}

interface ResponsesApiRefusalDoneEvent {
  type: 'response.refusal.done';
  refusal?: string;
}

type ResponsesApiStreamEvent =
  | ResponsesApiErrorEvent
  | ResponsesApiOutputTextDeltaEvent
  | ResponsesApiOutputTextDoneEvent
  | ResponsesApiResponseCompletedEvent
  | ResponsesApiResponseDoneEvent
  | ResponsesApiResponseFailedEvent
  | ResponsesApiResponseIncompleteEvent
  | ResponsesApiContentPartDoneEvent
  | ResponsesApiRefusalDeltaEvent
  | ResponsesApiRefusalDoneEvent
  | {
      type?: string;
    };

export class StreamingUnsupportedError extends Error {
  constructor(message = 'Streaming not available in this runtime.') {
    super(message);
    this.name = 'StreamingUnsupportedError';
  }
}

export function extractTextFromEnvelope(data: ResponseEnvelope): string {
  if (typeof data.output_text === 'string' && data.output_text.trim().length > 0) {
    return data.output_text.trim();
  }

  const text = data.output
    ?.flatMap((item) => item.content ?? [])
    .map((content) => {
      if (typeof content.text === 'string') {
        return content.text;
      }

      return '';
    })
    .join('')
    .trim();

  return text ?? '';
}

export function extractRefusalFromEnvelope(data: ResponseEnvelope): string {
  const refusal = data.output
    ?.flatMap((item) => item.content ?? [])
    .map((content) => {
      if (typeof content.refusal === 'string') {
        return content.refusal;
      }

      return '';
    })
    .join('')
    .trim();

  return refusal ?? '';
}

export function describeResponseIssue(data: ResponseEnvelope): string | null {
  if (data.error?.message) {
    return data.error.message;
  }

  const refusal = extractRefusalFromEnvelope(data);
  if (refusal) {
    return refusal;
  }

  const reason = data.incomplete_details?.reason?.trim();
  if (data.status && data.status !== 'completed') {
    return reason
      ? `The model did not complete the response (${reason}).`
      : `The model did not complete the response (${data.status}).`;
  }

  if (reason) {
    return `The model did not complete the response (${reason}).`;
  }

  return null;
}

function normalizeStreamBuffer(buffer: string): string {
  return buffer.replace(/\r\n/g, '\n');
}

function splitEventBlocks(buffer: string): { blocks: string[]; rest: string } {
  const normalized = normalizeStreamBuffer(buffer);
  const blocks = normalized.split('\n\n');
  const rest = blocks.pop() ?? '';

  return { blocks, rest };
}

function extractEventData(block: string): string | null {
  const lines = block
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const dataLines = lines
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trim());

  if (dataLines.length === 0) {
    return null;
  }

  return dataLines.join('\n');
}

export async function parseResponsesSseStream(
  response: Response,
  onDelta?: (partialText: string) => void,
): Promise<NudgeResult> {
  if (!response.body || typeof response.body.getReader !== 'function') {
    throw new StreamingUnsupportedError();
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let fullText = '';
  let textFromContentPartDone = '';
  let finalTextFromDoneEvent = '';
  let refusalText = '';
  let finalEnvelope: ResponseEnvelope | undefined;

  const consumeEventBlock = (block: string) => {
    const rawData = extractEventData(block);

    if (!rawData || rawData === '[DONE]') {
      return;
    }

    const event = JSON.parse(rawData) as ResponsesApiStreamEvent;

    if ('error' in event && event.error?.message) {
      throw new Error(event.error.message);
    }

    if (
      'type' in event &&
      event.type === 'response.output_text.delta' &&
      'delta' in event &&
      typeof event.delta === 'string'
    ) {
      fullText += event.delta;
      onDelta?.(fullText);
    }

    if (
      'type' in event &&
      event.type === 'response.output_text.done' &&
      'text' in event &&
      typeof event.text === 'string'
    ) {
      finalTextFromDoneEvent = event.text;
    }

    if (
      'type' in event &&
      event.type === 'response.content_part.done' &&
      'part' in event &&
      event.part
    ) {
      if (
        (event.part.type === 'text' || event.part.type === 'output_text') &&
        typeof event.part.text === 'string'
      ) {
        textFromContentPartDone = event.part.text;
      }

      if (event.part.type === 'refusal' && typeof event.part.refusal === 'string') {
        refusalText = event.part.refusal;
      }
    }

    if (
      'type' in event &&
      event.type === 'response.refusal.delta' &&
      'delta' in event &&
      typeof event.delta === 'string'
    ) {
      refusalText += event.delta;
    }

    if (
      'type' in event &&
      event.type === 'response.refusal.done' &&
      'refusal' in event &&
      typeof event.refusal === 'string'
    ) {
      refusalText = event.refusal;
    }

    if (
      'type' in event &&
      (
        event.type === 'response.completed' ||
        event.type === 'response.done' ||
        event.type === 'response.failed' ||
        event.type === 'response.incomplete'
      ) &&
      'response' in event &&
      event.response
    ) {
      finalEnvelope = event.response;
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const { blocks, rest } = splitEventBlocks(buffer);
      buffer = rest;

      for (const block of blocks) {
        consumeEventBlock(block);
      }
    }

    if (buffer.trim().length > 0) {
      consumeEventBlock(buffer);
    }
  } finally {
    reader.releaseLock();
  }

  const resolvedText = finalEnvelope
    ? extractTextFromEnvelope(finalEnvelope) || finalTextFromDoneEvent || textFromContentPartDone || fullText
    : finalTextFromDoneEvent || textFromContentPartDone || fullText;

  if (!resolvedText) {
    throw new Error(
      describeResponseIssue(finalEnvelope ?? {}) || refusalText.trim() || 'The model returned an empty nudge.',
    );
  }

  return {
    text: resolvedText,
    usageTotalTokens: finalEnvelope?.usage?.total_tokens ?? 0,
  };
}
