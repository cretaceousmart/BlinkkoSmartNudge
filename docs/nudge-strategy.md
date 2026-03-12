# Blinkko Smart Nudge Strategy

## 1. Prompt design and multilingual support

The prompt is split into two parts:

- `system prompt`: stores stable rules for Blinkko's voice and safety constraints
- `user prompt`: carries dynamic runtime context such as GI, weather, time, interests, and recent nudge history

This split keeps the brand voice consistent while making the business context easy to change without rewriting the whole instruction set.

### Why this design works

- Blinkko's tone stays stable across requests because the identity rules live in one place.
- Context stays structured, so it is easy to reason about why a specific nudge was generated.
- Future A/B tests become simpler because tone rules and data inputs are separated.

### Tone policy

- `S / A`: more upbeat and proactive
- `B`: gentle and optional
- `C`: soft encouragement with low pressure
- `D`: quiet comfort and minimal nudging

The prompt also requires:

- third-person Blinkko voice
- 1 to 2 short sentences
- concrete, situational advice
- no commanding or judgmental language
- avoidance of repeated wording and repeated suggestion patterns

### Multi-language support

The take-home demo keeps the UI in English by default and exposes a lightweight `EN` / `中文` toggle in the message panel so the reviewer can compare prompt behavior across two output languages.

To support more languages later, the same prompt structure can be preserved:

- keep semantic rules in the system prompt
- add a `language` or `locale` field in the runtime context
- instruct the model to preserve tone policy while only changing output language

That approach keeps Blinkko's persona stable across languages instead of rewriting the whole prompt per locale.

## 2. Avoiding repetition and notification fatigue

The prototype demonstrates a lightweight anti-repeat strategy suitable for a take-home:

- store the latest 5 nudges locally
- send the latest 3 summaries back into the prompt
- instruct the model to avoid repeated wording and repeated suggestion types
- detect exact normalized duplicates locally
- if a duplicate happens, make one rewrite pass with a stricter instruction

For a production Blinkko system, I would add a second layer of delivery policy on top of content generation:

- per-zone daily caps
- cooldown windows between nudges
- preference learning from dismissed vs engaged nudges
- variation across suggestion categories such as coffee, walk, reading, or reach-out
- event-aware suppression, for example avoiding multiple nudges in a short window

This combination prevents both content repetition and the feeling of being spammed.

## 3. Mobile LLM latency, network reliability, and token cost control

### Latency and weak network handling

The prototype uses the following client-side protections:

- 10 second request timeout
- 1 retry for transient failures
- retry only on network errors, `408`, `429`, and `5xx`
- streaming output when available so the screen feels responsive earlier
- fallback to a non-streaming JSON request if the runtime does not expose a readable stream
- preserve the last successful nudge on screen even when a later request fails

This keeps the UI understandable without building a larger offline system.

### Token and cost control

Because the input schema is fixed and small, I did not add pre-request token estimation. Instead, the prototype uses actual API usage returned by DashScope:

- after each request, read `usage.total_tokens`
- persist that usage locally by local calendar day
- show a soft warning at `8000` tokens
- disable generation at `12000` tokens for the day

This is intentionally a demo-friendly controller rather than a production billing system.

### Production follow-up

In a real app, I would move LLM requests behind a backend and add:

- centralized token accounting
- key protection
- model routing between faster and more capable models
- caching for repeated contexts
- server-side notification policy and deduplication

That would reduce cost, improve security, and make the nudge policy easier to evolve.
