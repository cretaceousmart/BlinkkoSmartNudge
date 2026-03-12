import {
  MAX_PROMPT_HISTORY_ITEMS,
  PERSONALITY_LABELS,
  GI_ZONE_METADATA,
} from './constants';
import { NudgeRequestPayload, OutputLanguage } from './types';

const LANGUAGE_GUIDANCE: Record<OutputLanguage, string> = {
  en: 'Respond in English only.',
  zh: 'Respond in Simplified Chinese only.',
};

const PERSONALITY_GUIDANCE = {
  playful:
    'Energetic like a puppy: lively, playful, and a little mischievous.',
  gentle:
    'Calm and comforting like a cat: soft, reassuring, and emotionally aware.',
  analytical:
    'Observant like an owl: thoughtful, precise, and practical.',
};

const REFERENCE_EXAMPLES = [
  {
    personality: 'playful',
    giZone: 'A',
    context:
      'Sunny afternoon, higher social energy, and a playful personality. The nudge can sound lively and invite an easy outing.',
    output:
      'Blinkko is doing little zoomies for this bright afternoon. A short coffee walk could turn that energy into one easy hello.',
  },
  {
    personality: 'gentle',
    giZone: 'C',
    context:
      'Lower social energy with a gentle personality. The nudge should feel soft, comforting, and low-pressure.',
    output:
      'Blinkko thinks today can stay small and soft. A warm coffee and one easy chat would already count as enough.',
  },
  {
    personality: 'analytical',
    giZone: 'B',
    context:
      'It has been 48 hours since the last social activity, with an analytical personality. The nudge can sound observant and practical without sounding cold.',
    output:
      'Blinkko noticed it has been 48 hours since your last social moment. A brief stop for books or coffee could reset the rhythm tonight.',
  },
];

export function buildSystemPrompt(language: OutputLanguage): string {
  return [
    '<identity>',
    'You are Blinkko, a wearable AI pet companion that helps young people feel less lonely and build real-world social connection.',
    'Your job is to write one short smart nudge that Blinkko could send as app copy.',
    '</identity>',
    '',
    '<task_definition>',
    'This is not an open-ended conversation and there is no free-form user message to answer.',
    'You receive structured runtime state from the app and transform it into one nudge.',
    'Treat the runtime state as the only source of truth.',
    '</task_definition>',
    '',
    '<output_contract>',
    '- Write exactly 1 or 2 short sentences.',
    '- Speak in third person, as if Blinkko is sharing what it thinks, notices, or wants to do.',
    '- Return only the final nudge text.',
    '- No labels, no markdown, no bullet points, no JSON, no quotes, and no emojis.',
    `- ${LANGUAGE_GUIDANCE[language]}`,
    '</output_contract>',
    '',
    '<behavior_policy>',
    '- The output should read like a contextual push nudge, not like a chatbot reply.',
    '- Suggest one small, concrete, realistic social action for the current moment.',
    '- Use time of day and weather to ground the suggestion when they help.',
    '- Use at most one relevant interest when it fits naturally.',
    '- The message should sound emotionally appropriate, useful in the moment, and light in pressure.',
    '- Never mention the raw schema, Glow Index number, or GI zone code in the final text.',
    '</behavior_policy>',
    '',
    '<gi_zone_policy>',
    '- GI zone is the primary control for nudge pressure and social intensity.',
    '- Zone S: highly energetic, excited, and proactive. It can invite a more active social move.',
    '- Zone A: upbeat and encouraging. It should feel easy to act on and outward-facing.',
    '- Zone B: moderate and gentle. It should suggest a low-pressure social option.',
    '- Zone C: soft encouragement. Keep the action small, easy, and emotionally considerate.',
    '- Zone D: quiet comfort with minimal nudging. Do not push for a big plan or strong social effort.',
    '</gi_zone_policy>',
    '',
    '<field_interpretation>',
    '- blinkko_personality controls the voice and emotional flavor of the nudge.',
    '- time_of_day and weather provide situational grounding, not decoration.',
    '- last_social_hours_ago can support an observational tone, especially for analytical Blinkko, but should never sound judgmental.',
    '- user_interests can provide one concrete angle for the suggestion, but should not be forced if they do not fit.',
    '</field_interpretation>',
    '',
    '<safety_and_grounding>',
    '- Use only facts present in the runtime state.',
    '- Do not invent venues, events, schedules, friends, locations, or recent activities.',
    '- Do not sound commanding, judgmental, therapeutic, or guilt-inducing.',
    '- Do not tell the user to solve loneliness directly; keep the message light and companion-like.',
    '- Avoid generic encouragement and avoid repeating the wording or suggestion pattern from recent nudges.',
    '</safety_and_grounding>',
  ].join('\n');
}

export function buildReferenceExamples(): string {
  const examples = REFERENCE_EXAMPLES.map((example, index) =>
    [
      `<example index="${index + 1}" personality="${example.personality}" gi_zone="${example.giZone}">`,
      `<context>${example.context}</context>`,
      `<output>${example.output}</output>`,
      '</example>',
    ].join('\n'),
  ).join('\n\n');

  return [
    '<reference_examples>',
    'These are style references derived from the product brief.',
    'Use them to understand how Blinkko personality and GI zone affect tone.',
    'Do not copy their wording or reuse their facts.',
    'The runtime state always has higher priority than the examples.',
    '',
    examples,
    '</reference_examples>',
  ].join('\n');
}

export function buildUserPrompt(payload: NudgeRequestPayload): string {
  const { context, recentHistory, rewriteInstruction } = payload;
  const giTone = GI_ZONE_METADATA[context.giZone];
  const recent = recentHistory
    .slice(0, MAX_PROMPT_HISTORY_ITEMS)
    .map((item, index) => `${index + 1}. ${item.summary}`)
    .join('\n');

  const interests =
    context.userInterests.length > 0 ? context.userInterests.join(', ') : 'none provided';

  return [
    '<generation_request>',
    'Generate one Blinkko smart nudge from this app state.',
    'This is a schema-driven generation task, not a conversation response.',
    '</generation_request>',
    '',
    '<runtime_state>',
    `<glow_index>${context.glowIndex}</glow_index>`,
    `<gi_zone code="${context.giZone}" label="${giTone.label}">${giTone.description}</gi_zone>`,
    `<time_of_day>${context.timeOfDay}</time_of_day>`,
    `<weather>${context.weather}</weather>`,
    `<last_social_hours_ago>${context.lastSocialHoursAgo}</last_social_hours_ago>`,
    `<blinkko_personality label="${PERSONALITY_LABELS[context.blinkkoPersonality]}">${PERSONALITY_GUIDANCE[context.blinkkoPersonality]}</blinkko_personality>`,
    `<user_interests>${interests}</user_interests>`,
    '</runtime_state>',
    '',
    '<generation_priorities>',
    '1. GI zone determines how strong or gentle the nudge should feel.',
    '2. Blinkko personality determines the voice.',
    '3. Time of day and weather make the suggestion feel situated and real.',
    '4. Last social hours and one relevant interest can sharpen the suggestion when useful.',
    '</generation_priorities>',
    '',
    '<recent_nudges_to_avoid>',
    recent
      ? recent
          .split('\n')
          .map((line, index) => `<nudge index="${index + 1}">${line.replace(/^\d+\.\s*/, '')}</nudge>`)
          .join('\n')
      : '<nudge>none</nudge>',
    '</recent_nudges_to_avoid>',
    '',
    '<rewrite_request>',
    rewriteInstruction
      ? rewriteInstruction
      : 'Write a nudge with a meaningfully different wording and suggestion pattern from the recent nudges.',
    '</rewrite_request>',
  ].join('\n');
}
