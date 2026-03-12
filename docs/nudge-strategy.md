# Blinkko Smart Nudge Strategy

## 1. Prompt design and multilingual support

The prompt is built as one dynamic instruction block per request.

That single prompt combines:

- an identity block that includes Blinkko's stable role and the active personality mode
- a task block that includes both the generation goal and the current app state
- a context block that turns the current `glowIndex` and `giZone` into a direct user-state description for this request
- a separate output-rules block for language and plain-text formatting

### Why this design works

- The model sees the exact current situation in one place instead of reconstructing intent across multiple prompt layers.
- The task and runtime state stay coupled, so the model has less reason to drift into generic or invented suggestions.
- GI is injected as the current user's state, so the model does not have to infer tone from an abstract policy statement.
- The request stays compact while still keeping Blinkko's voice and guardrails clear.

### Tone policy

- `S / A`: more upbeat and proactive
- `B`: gentle and optional
- `C`: soft encouragement with low pressure
- `D`: quiet comfort and minimal nudging

The prompt also requires:

- third-person Blinkko voice
- 1 to 2 short sentences
- concrete, situational advice
- plain-text output with no labels or markdown
- no commanding or judgmental language
- avoidance of invented details or off-context suggestions

### Multi-language support

The take-home demo keeps the UI in English by default and exposes a lightweight `EN` / `中文` toggle in the message panel so the reviewer can compare prompt behavior across two output languages.

To support more languages later, the same prompt structure can be preserved:

- keep the same prompt structure
- switch only the language guidance line
- keep GI, personality, and runtime context logic unchanged

That approach keeps Blinkko's persona stable across languages instead of maintaining separate prompt templates per locale.

## 2. Avoiding repetition and notification fatigue

The prototype currently keeps generation focused on the immediate task state and does not feed prior nudge history back into the runtime request.

If Blinkko needed to send multiple nudges in one day, I would add a second delivery-policy layer on top of content generation:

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
- keep the first-pass prompt stable and compact so the request body is easier to cache and reason about

This is intentionally a demo-friendly controller rather than a production billing system.

### Production follow-up

In a real app, I would move LLM requests behind a backend and add:

- centralized token accounting
- key protection
- model routing between faster and more capable models
- caching for repeated contexts
- server-side notification policy and deduplication

That would reduce cost, improve security, and make the nudge policy easier to evolve.
