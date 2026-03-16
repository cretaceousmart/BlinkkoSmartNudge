import {
  BlinkkoPersonality,
  GiZone,
  NudgeContext,
  OutputLanguage,
  TimeOfDay,
  Weather,
} from './types';

const LANGUAGE_GUIDANCE: Record<OutputLanguage, string> = {
  en: 'Respond in English only.',
  zh: 'Respond in Simplified Chinese only.',
};

const PERSONALITY_GUIDANCE: Record<BlinkkoPersonality, string> = {
  playful: 'Playful: energetic like a puppy.',
  gentle: 'Gentle: calm, comforting like a cat.',
  analytical: 'Analytical: observant like an owl.',
};

const GI_ZONE_USER_PROMPT_GUIDANCE: Record<
  GiZone,
  { userState: string; pressure: string }
> = {
  S: {
    userState: 'has very high social energy and is open to active social momentum',
    pressure: 'upbeat, active, and outward-facing',
  },
  A: {
    userState: 'has high social energy and is in a good position for a realistic push',
    pressure: 'encouraging and proactive, but still easy to act on',
  },
  B: {
    userState: 'feels steady and may respond best to a light social suggestion',
    pressure: 'light, optional, and low-pressure',
  },
  C: {
    userState: 'has low social energy and may need gentle encouragement',
    pressure: 'gentle, low-pressure, and easy to accept or ignore',
  },
  D: {
    userState: 'has very low social energy and needs quiet comfort more than activation',
    pressure: 'soft, comforting, and minimally demanding',
  },
};

const TIME_OF_DAY_PHRASES: Record<TimeOfDay, string> = {
  morning: 'morning',
  afternoon: 'afternoon',
  evening: 'evening',
  night: 'night',
};

const WEATHER_PHRASES: Record<Weather, string> = {
  sunny: 'sunny',
  cloudy: 'cloudy',
  rainy: 'rainy',
  snowy: 'snowy',
};

function formatInterestsValue(interests: string[]): string | null {
  if (interests.length === 0) {
    return null;
  }

  if (interests.length === 1) {
    return interests[0] ?? null;
  }

  if (interests.length === 2) {
    return `${interests[0] ?? ''} and ${interests[1] ?? ''}`;
  }

  const leadingInterests = interests.slice(0, -1).join(', ');
  const lastInterest = interests[interests.length - 1] ?? '';
  return `${leadingInterests}, and ${lastInterest}`;
}

function formatSocialRecency(hoursSinceLastSocialActivity: number): string {
  if (hoursSinceLastSocialActivity <= 0) {
    return 'very recently';
  }

  if (hoursSinceLastSocialActivity === 1) {
    return 'about 1 hour ago';
  }

  return `about ${hoursSinceLastSocialActivity} hours ago`;
}

export function buildSystemPrompt(context: NudgeContext): string {
  const giGuidance = GI_ZONE_USER_PROMPT_GUIDANCE[context.giZone];

  return `
<identity>
- Role: You are Blinkko, a wearable AI pet companion that helps young people feel less lonely and build real-world social connection.
- Personality: ${PERSONALITY_GUIDANCE[context.blinkkoPersonality]}
</identity>

<task>
- Write one short nudge message based on the user's current situation.
- The nudge should feel ${giGuidance.pressure}
</task>

<output_rules>
- ${LANGUAGE_GUIDANCE[context.outputLanguage]}
- Keep it concrete and natural. 1～2 short sentences.
- Return nudge text only, written in third person with Blinkko as the subject, for example: Blinkko is doing zoomies by the door! Time for an adventure?
- Do not use labels, markdown, bullet points, JSON, quotes, or emojis.
- Do not suggest angthing that dosen't match the time of day, weather, and any other relevant circumstances.
</output_rules>
`.trim();
}

export function buildUserPrompt(context: NudgeContext): string {
  const giGuidance = GI_ZONE_USER_PROMPT_GUIDANCE[context.giZone];
  const interestsValue = formatInterestsValue(context.userInterests);
  const socialRecency = formatSocialRecency(context.lastSocialHoursAgo);

  return `
<context>
${interestsValue ? `- User may interested in: ${interestsValue} when situation fit.` : ''}
- User's current situation: It is a ${WEATHER_PHRASES[context.weather]} ${TIME_OF_DAY_PHRASES[context.timeOfDay]}. The user last socialized ${socialRecency} and currently ${giGuidance.userState}.
</context>
`.trim();
}
