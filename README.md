# Blinkko Smart Nudge

Single-screen Expo prototype for Blinkko's mobile developer take-home. The app takes structured context, calls Alibaba Cloud DashScope Responses API, and generates a short smart nudge in Blinkko's voice.

## Why Expo + TypeScript

- Expo keeps the setup lightweight and reviewer-friendly for a one-screen prototype.
- TypeScript keeps prompt inputs, generation states, and storage boundaries explicit.
- The architecture stays intentionally small: one feature folder, a few pure helpers, and a single page.

## Tech Choices

- `Expo + React Native + TypeScript`
- `DashScope Responses API` with `qwen3.5-plus` by default
- `AsyncStorage` for local nudge history and daily token accounting
- `@react-native-community/slider` for Glow Index adjustment

## Run Locally

1. Use Node `20.19.4` or newer.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy the env example and add a DashScope API key:

   ```bash
   cp .env.example .env.local
   ```

4. Set:

   ```bash
   EXPO_PUBLIC_DASHSCOPE_API_KEY=your_key_here
   EXPO_PUBLIC_DASHSCOPE_MODEL=qwen3.5-plus
   EXPO_PUBLIC_DASHSCOPE_BASE_URL=https://dashscope.aliyuncs.com/api/v2/apps/protocols/compatible-mode/v1
   ```

   If your DashScope key is issued for the international region, switch the base URL to:

   ```bash
   EXPO_PUBLIC_DASHSCOPE_BASE_URL=https://dashscope-intl.aliyuncs.com/api/v2/apps/protocols/compatible-mode/v1
   ```

5. Start Expo:

   ```bash
   npm run start
   ```

If your shell defaults to Node 18, switch to Node 20 first. On this machine that can be done with:

```bash
source ~/.nvm/nvm.sh && nvm use 20.19.4
```

## Architecture

The implementation stays feature-first inside `src/features/nudge/`.

- `NudgeScreen.tsx`: feature-level screen container that wires the page together
- `prompt.ts`: builds one dynamic prompt directly from the current app state
- `service.ts`: calls DashScope, handles streaming, timeout, retry, and fallback to non-streaming
- `storage.ts`: persists local daily token usage
- `hooks/`: keeps feature hooks separate from the screen and leaf components
- `components/`: keeps UI pieces small and presentation-focused
- `src/theme/`: stores shared visual tokens outside any single feature

`App.tsx` only wires the safe area provider and renders the single screen.

## What Is Implemented

- Glow Index to GI Zone mapping
- Compact GI value and GI zone display in the control surface
- Context controls for all required inputs
- Streaming nudge display with fallback to non-streaming JSON mode
- Error state and loading state inside the fixed nudge message panel
- Local token accounting with soft and hard demo limits, plus a test-only reset control
- A single dynamic prompt built from the current structured app state
- English-first demo flow with a lightweight `EN` / `中文` toggle in the message panel

## What Is Intentionally Out Of Scope

- Production-safe backend proxy for DashScope keys
- Push notification scheduling or background delivery
- BLE device integration
- Full app localization
- Formal automated test coverage beyond lightweight manual verification

## Demo-Only Security Note

This prototype reads `EXPO_PUBLIC_DASHSCOPE_API_KEY` on the client so the reviewer can run it quickly. That is acceptable for a take-home demo, but not for production. In a real app, the DashScope call should move behind a backend or serverless proxy to avoid exposing secrets in the mobile bundle.

## Manual Review Checklist

- Move Glow Index from `D` to `S` and confirm the tone changes.
- Change weather or time of day and confirm the advice becomes more concrete.
- Switch personality and confirm the writing style changes.
- Toggle `EN` / `中文` in the message panel and confirm the next generation follows the selected language.
- Confirm the token counter updates after each request and that `Clear` resets the local daily total.
- Confirm the soft token warning and hard token lockout appear after repeated calls.

## Submission Files

- App source in this repository
- Strategy document: `docs/nudge-strategy.md`
- PDF brief retained at the repo root for reference
