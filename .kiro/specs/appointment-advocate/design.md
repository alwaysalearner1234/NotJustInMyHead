# Design Document

## Overview

Appointment Advocate turns a free-text or spoken symptom description into an editable, doctor-ready one-page summary that the user can download as a PDF. It is a TypeScript monorepo with a React (Vite) Frontend and a Node/Express Backend that calls an LLM API.

Key decisions:

- **Stateless Backend.** The Backend keeps no database and writes nothing to disk. This satisfies the privacy requirements (Requirement 8) with the least machinery.
- **Schema-validated LLM output.** The LLM is asked for JSON. Both the Backend and the Frontend validate it with the same shared zod schema, so malformed output never reaches the user (Requirements 3.6, 9.2).
- **Pure logic modules.** Validation, urgent-symptom detection, summary reducers and rate limiting are pure functions. They are unit tested and property tested without a browser or network.
- **Client-side PDF.** The Frontend generates the PDF with `jspdf`, so no health data is sent anywhere beyond the single summary request.
- **Browser speech recognition.** Voice input uses the Web Speech API, with no server-side audio handling.
- **Shared package.** The Summary schema and types live in `shared/` and are imported by both sides.

## Architecture

```mermaid
flowchart LR
  U[User] --> FE[Frontend: React + Vite]
  FE -->|POST /api/summary| BE[Backend: Express]
  BE --> RL[Rate limiter]
  RL --> V[Request validator]
  V --> LLM[LLM_Service]
  LLM --> SV[Summary schema validation]
  SV --> BE
  BE --> FE
  FE --> PDF[jspdf: Summary_PDF]
```

Project layout:

```
shared/   summarySchema.ts, limits.ts
server/   index.ts, routes/summary.ts, llmClient.ts, rateLimiter.ts, prompt.ts, logger.ts
web/      src/components, src/lib (validation, urgent, summaryReducer, pdf, speech)
```

## Components and Interfaces

### Shared

```ts
// shared/limits.ts
export const MIN_LENGTH = 20;
export const MAX_LENGTH = 5000;
export const WARN_THRESHOLD = 4500;
export const MIN_QUESTIONS = 3;
export const MAX_QUESTIONS = 8;
export const MAX_TIMELINE_ENTRIES = 10;
```

### Backend

| Module | Responsibility |
|---|---|
| `routes/summary.ts` | `POST /api/summary` accepts `{ description: string }`, returns `Summary` or `{ error: { code, message } }` |
| `llmClient.ts` | `generateSummary(description): Promise<unknown>` calls the LLM with a 30 second timeout |
| `prompt.ts` | System prompt: use only the user's facts, write "not specified" for missing values, no diagnosis or treatment, return JSON |
| `rateLimiter.ts` | `createRateLimiter({ limit: 10, windowMs: 60000 })` exposing `allow(clientId, now): boolean` |
| `logger.ts` | Logs method, path, status and duration only. Never logs bodies |

Error codes: `INVALID_INPUT` (400), `RATE_LIMITED` (429), `LLM_FAILED` (502), `LLM_TIMEOUT` (504), `BAD_LLM_OUTPUT` (502).

### Frontend

| Module | Responsibility |
|---|---|
| `lib/validation.ts` | `validateDescription(text): { ok: true } or { ok: false, reason: "TOO_SHORT" or "TOO_LONG" }` and `remainingChars(text): number or null` |
| `lib/urgent.ts` | `detectUrgent(text): boolean` against a keyword list (chest pain, can't breathe, severe bleeding, and similar) |
| `lib/summaryReducer.ts` | Pure actions: `editField`, `removeQuestion`, `addQuestion` |
| `lib/speech.ts` | Wraps `SpeechRecognition`, exposes `isSupported()`, `start()`, `stop()`, and `appendTranscript(existing, transcript)` |
| `lib/pdf.ts` | `buildSummaryPdf(summary, date): jsPDF`, scales font to keep one page |
| `components/SymptomForm` | Text field, character counter, voice button, submit |
| `components/SummaryView` | Editable fields, question list, regenerate and download controls, `aria-live` region |
| `components/Disclaimer`, `components/EmergencyNotice` | Static notices |

Flow: the form validates, `detectUrgent` runs on submit, and the notice shows if true. The Frontend then calls the API with a loading state, validates the response with the shared schema, and shows `SummaryView`. On error the description stays in state and a retry button is shown.

## Data Models

```ts
// shared/summarySchema.ts (zod)
const NOT_SPECIFIED = "not specified";

TimelineEntry = {
  symptom: string;
  onset: string;      // "not specified" if absent
  duration: string;   // "not specified" if absent
  frequency: string;  // "not specified" if absent
  severity: string;   // "not specified" if absent
}

Summary = {
  chiefConcern: string;
  timeline: TimelineEntry[];        // 1 to 10 entries
  keyDetails: string[];
  suggestedQuestions: string[];     // 3 to 8 entries
}
```

`normalizeSummary(raw)` fills any missing timeline field with `"not specified"` before validation.

## Error Handling

| Condition | Backend response | Frontend behavior |
|---|---|---|
| Description too short or long | 400 `INVALID_INPUT` | Inline message (also checked client-side first) |
| More than 10 requests per minute per client | 429 `RATE_LIMITED` | Message to wait, retry button |
| LLM error | 502 `LLM_FAILED` | Error message, retry button, text preserved |
| LLM exceeds 30 seconds | 504 `LLM_TIMEOUT` | Same as above |
| LLM output fails schema | 502 `BAD_LLM_OUTPUT` | Same as above |
| Microphone denied | n/a | Message that voice is unavailable, text field stays usable |
| Browser lacks speech support | n/a | Voice control hidden |

The API key is read from `process.env.LLM_API_KEY` and is never included in any response. Deployed environments are served over HTTPS by the hosting platform (Vercel or similar). That requirement is covered by deployment configuration, not application code.

## Testing Strategy

- **Property-based tests** with `fast-check` and `vitest`, at least 100 iterations each, for the pure logic listed under Correctness Properties.
- **Example tests** with `vitest` and React Testing Library for UI rendering and wiring: text field, voice control visibility, loading indicator, editable fields, regenerate, disclaimer placement, PDF date and disclaimer, API key absence from responses, and prompt content.
- **Edge-case tests** with a mocked LLM client and fake timers: LLM error, 30 second timeout, microphone denied, description preserved on error.
- **Accessibility checks** with `jest-axe` for labels and `aria-live`, plus a manual keyboard pass. Color contrast is verified against the design tokens.
- **Not covered by automated tests:** that summaries contain only user-provided facts and that questions are relevant (3.3, 4.2). These depend on LLM quality, so the prompt constrains them and a manual review of sample inputs is done before the demo. HTTPS (8.4) is a deployment check.

## Correctness Properties

*A property is a characteristic that should hold across all valid executions. It is a formal statement of what the system should do.*

### Property 1: Description validation boundaries

*For any* string, `validateDescription` returns `TOO_SHORT` when the trimmed length is under 20, `TOO_LONG` when the length is over 5000, and `ok` otherwise.

**Validates: Requirements 1.2, 1.3**

### Property 2: Remaining character count

*For any* string, `remainingChars` returns `5000 - length` when the length is over 4500, and no value otherwise.

**Validates: Requirements 1.4**

### Property 3: Transcript append

*For any* existing text and transcript, `appendTranscript` returns a string that starts with the existing text and ends with the transcript.

**Validates: Requirements 2.2**

### Property 4: Summary schema round trip and rejection

*For any* valid Summary, serializing to JSON and parsing with the schema yields an equal Summary. *For any* object that lacks a required section, has fewer than 3 or more than 8 questions, or has a wrong type, the schema rejects it.

**Validates: Requirements 3.2, 3.6, 4.1, 9.2**

### Property 5: Missing timeline fields are normalized

*For any* raw timeline entry with any subset of onset, duration, frequency or severity missing, `normalizeSummary` sets each missing field to `"not specified"` and leaves present fields unchanged.

**Validates: Requirements 3.4**

### Property 6: Question list edits

*For any* Summary and question index, `removeQuestion` yields a list one shorter with all other questions in the same order. *For any* Summary and non-empty question text, `addQuestion` yields a list that ends with that text and preserves the earlier questions.

**Validates: Requirements 4.3, 4.4**

### Property 7: Field edits are isolated

*For any* Summary, field and new value, `editField` returns a Summary where that field has the new value and every other field is unchanged.

**Validates: Requirements 5.2**

### Property 8: PDF fits one page

*For any* valid Summary with up to 8 questions and up to 10 timeline entries, `buildSummaryPdf` produces a document with exactly one page.

**Validates: Requirements 6.2**

### Property 9: Urgent symptom detection

*For any* text that contains an urgent keyword in any letter case, `detectUrgent` returns true. *For any* text that contains no urgent keyword, it returns false.

**Validates: Requirements 7.2**

### Property 10: No content in logs

*For any* description submitted to the Backend, no captured log output contains the description text.

**Validates: Requirements 8.2**

### Property 11: Rate limiter window

*For any* sequence of request timestamps from one client, `allow` returns true for a request only if fewer than 10 allowed requests from that client fall within the preceding 60 seconds.

**Validates: Requirements 9.4**
