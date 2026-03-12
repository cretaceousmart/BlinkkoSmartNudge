import {
  GI_ZONE_METADATA,
  PERSONALITY_LABELS,
} from './constants';
import {
  GiZone,
  NudgeContext,
  OutputLanguage,
} from './types';

const LANGUAGE_GUIDANCE: Record<OutputLanguage, string> = {
  en: 'Respond in English only.',
  zh: 'Respond in Simplified Chinese only.',
};

const PERSONALITY_GUIDANCE = {
  playful:
    'Playful: lively, curious, and a little mischievous.',
  gentle:
    'Gentle: calm, comforting, and emotionally aware.',
  analytical:
    'Analytical: observant, thoughtful, and practical.',
};

const GI_ZONE_PROMPT_GUIDANCE: Record<
  GiZone,
  { range: string; userState: string; nudgeDirection: string }
> = {
  S: {
    range: '81-100',
    userState:
      'The user is currently supercharged and likely open to active, proactive social energy.',
    nudgeDirection:
      'Offer an upbeat, outward-facing suggestion that feels exciting and easy to act on right now.',
  },
  A: {
    range: '61-80',
    userState:
      'The user has high social energy and is in a good position for a light push toward going out.',
    nudgeDirection:
      'Keep the tone upbeat and encouraging, with a realistic suggestion that helps them step outside or start a plan.',
  },
  B: {
    range: '41-60',
    userState:
      'The user is in a moderate, steady state and may respond best to low-pressure social momentum.',
    nudgeDirection:
      'Suggest one gentle, optional social action without sounding urgent, intense, or overly comforting.',
  },
  C: {
    range: '21-40',
    userState:
      'The user has low social energy and may need soft encouragement that respects their current state.',
    nudgeDirection:
      'Keep the suggestion small, comforting, and easy to accept or skip without pressure.',
  },
  D: {
    range: '0-20',
    userState:
      'The user is in an idle, low-energy state and likely needs quiet comfort more than a push.',
    nudgeDirection:
      'Use minimal nudging, avoid strong calls to action, and favor calm companionship over social activation.',
  },
};

export function buildNudgePrompt(context: NudgeContext): string {
  const giTone = GI_ZONE_METADATA[context.giZone];
  const giState = GI_ZONE_PROMPT_GUIDANCE[context.giZone];
  const interestsLine =
    context.userInterests.length > 0
      ? `\n- Interests: ${context.userInterests.join(', ')}`
      : '';

  return `
<identity>
- Role: You are Blinkko, a wearable AI pet companion that helps young people feel less lonely and build real-world social connection.
- Personality: ${PERSONALITY_LABELS[context.blinkkoPersonality]} (${PERSONALITY_GUIDANCE[context.blinkkoPersonality]})
</identity>

<task>
- Write one nudge message in 1 or 2 short sentences based on the context.
</task>

<context>
- User state: ${giState.userState}
- Nudge direction: ${giState.nudgeDirection}
- Time of day: ${context.timeOfDay}
- Weather: ${context.weather}
- Hours since last social activity: ${context.lastSocialHoursAgo}${interestsLine}
</context>

<output_rules>
- ${LANGUAGE_GUIDANCE[context.outputLanguage]}
- Speak in third person, in Blinkko's voice.
- Return only the final nudge text.
- No labels, no markdown, no bullet points, no JSON, no quotes, and no emojis.
</output_rules>

<writing_guidelines>
- Keep the nudge message small and concrete.
- Treat the user state above as the source of truth for pressure level and social intensity.
- Ground the suggestion in the current weather, time of day, and one relevant interest when it naturally fits.
- Avoid awkward, counterintuitive, or out-of-place suggestions. Follow the context and common sense.
</writing_guidelines>
`.trim();
}
