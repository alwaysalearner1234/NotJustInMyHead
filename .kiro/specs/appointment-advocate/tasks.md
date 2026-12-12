# Implementation Plan: Appointment Advocate

## Overview

Build a TypeScript monorepo with `shared/`, `server/` and `web/` packages. Start with the shared schema, then the Backend and the pure Frontend logic, then wire up the UI. Property tests use `vitest` and `fast-check` with at least 100 iterations each.

## Tasks

- [x] 1. Scaffold the project
  - Create `shared/`, `server/` and `web/` with TypeScript, Vite (React) for `web/`, Express for `server/`, and `vitest` and `fast-check` for testing
  - Add `.env.example` with `LLM_API_KEY` and add `.env` to `.gitignore`
  - _Requirements: 8.3_

- [x] 2. Build the shared schema
  - [x] 2.1 Implement limits, Summary schema and normalization
    - Create `shared/limits.ts` and `shared/summarySchema.ts` with the zod schema and `normalizeSummary`
    - Fill missing timeline fields with `"not specified"`
    - Enforce 3 to 8 questions and 1 to 10 timeline entries
    - _Requirements: 3.2, 3.4, 3.6, 4.1_
  - [ ]* 2.2 Write property test for summary schema round trip and rejection
    - **Property 4: Summary schema round trip and rejection**
    - **Validates: Requirements 3.2, 3.6, 4.1, 9.2**
  - [ ]* 2.3 Write property test for timeline normalization
    - **Property 5: Missing timeline fields are normalized**
    - **Validates: Requirements 3.4**

- [x] 3. Build the Backend
  - [x] 3.1 Implement the rate limiter
    - Create `server/rateLimiter.ts` with `allow(clientId, now)`, limit 10 per 60 seconds
    - _Requirements: 9.4_
  - [ ]* 3.2 Write property test for the rate limiter window
    - **Property 11: Rate limiter window**
    - **Validates: Requirements 9.4**
  - [x] 3.3 Implement the content-free logger
    - Create `server/logger.ts` that logs method, path, status and duration only
    - _Requirements: 8.2_
  - [x] 3.4 Implement the prompt and LLM client
    - Create `server/prompt.ts` instructing the model to use only the user's facts, write "not specified" for missing values, give no diagnosis or treatment, and return JSON
    - Create `server/llmClient.ts` with a 30 second timeout, reading the key from `process.env.LLM_API_KEY`
    - _Requirements: 3.1, 3.3, 7.3, 8.3, 9.1_
  - [x] 3.5 Implement the summary route and server wiring
    - Create `server/routes/summary.ts` and `server/index.ts` with input validation, rate limiting, schema validation of LLM output, and the error codes from the design
    - Write no request content to disk or logs
    - _Requirements: 3.1, 8.1, 8.2, 9.1, 9.2, 9.4_
  - [ ]* 3.6 Write property test that logs never contain the description
    - **Property 10: No content in logs**
    - **Validates: Requirements 8.2**
  - [ ]* 3.7 Write edge-case and example tests for the Backend
    - Mock the LLM client for success, error, 30 second timeout (fake timers) and malformed output
    - Check the prompt contains the no-diagnosis instruction and that responses never contain the API key
    - _Requirements: 3.1, 7.3, 8.3, 9.1, 9.2_

- [x] 4. Checkpoint - Backend complete
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Build the Frontend logic modules
  - [x] 5.1 Implement description validation and character counter
    - Create `web/src/lib/validation.ts` with `validateDescription` and `remainingChars`
    - _Requirements: 1.2, 1.3, 1.4_
  - [ ]* 5.2 Write property test for description validation boundaries
    - **Property 1: Description validation boundaries**
    - **Validates: Requirements 1.2, 1.3**
  - [ ]* 5.3 Write property test for the remaining character count
    - **Property 2: Remaining character count**
    - **Validates: Requirements 1.4**
  - [x] 5.4 Implement urgent symptom detection
    - Create `web/src/lib/urgent.ts` with a case-insensitive keyword list
    - _Requirements: 7.2_
  - [ ]* 5.5 Write property test for urgent symptom detection
    - **Property 9: Urgent symptom detection**
    - **Validates: Requirements 7.2**
  - [x] 5.6 Implement the summary reducer
    - Create `web/src/lib/summaryReducer.ts` with `editField`, `removeQuestion` and `addQuestion`
    - _Requirements: 4.3, 4.4, 5.2_
  - [ ]* 5.7 Write property test for question list edits
    - **Property 6: Question list edits**
    - **Validates: Requirements 4.3, 4.4**
  - [ ]* 5.8 Write property test for isolated field edits
    - **Property 7: Field edits are isolated**
    - **Validates: Requirements 5.2**
  - [x] 5.9 Implement speech input helpers
    - Create `web/src/lib/speech.ts` with `isSupported`, `start`, `stop` and `appendTranscript`
    - Handle microphone permission denial
    - _Requirements: 2.1, 2.2, 2.3, 2.4_
  - [ ]* 5.10 Write property test for transcript append
    - **Property 3: Transcript append**
    - **Validates: Requirements 2.2**
  - [x] 5.11 Implement PDF generation
    - Create `web/src/lib/pdf.ts` with `buildSummaryPdf` using `jspdf`, including the date and Disclaimer, scaling content to one page
    - _Requirements: 6.1, 6.2, 6.3_
  - [ ]* 5.12 Write property test that the PDF fits one page
    - **Property 8: PDF fits one page**
    - **Validates: Requirements 6.2**

- [x] 6. Checkpoint - Frontend logic complete
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Build the user interface
  - [x] 7.1 Implement the symptom form
    - Create `SymptomForm` with the text field, counter, validation messages, and voice button (hidden when unsupported, with a message when the microphone is denied)
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.3, 2.4_
  - [x] 7.2 Implement the API client and app state
    - Call `POST /api/summary`, validate the response with the shared schema, show a loading indicator, preserve the description on error, and offer a retry
    - Run `detectUrgent` on submit
    - _Requirements: 3.1, 3.5, 3.6, 7.2, 9.1, 9.3_
  - [x] 7.3 Implement the summary view
    - Create `SummaryView` with editable fields, add and remove question controls, regenerate, and PDF download
    - _Requirements: 4.3, 4.4, 5.1, 5.2, 5.3, 6.1_
  - [x] 7.4 Implement the Disclaimer and Emergency Notice
    - Show the Disclaimer on the input and summary screens, and the Emergency Notice before the summary when an Urgent_Symptom is detected
    - _Requirements: 7.1, 7.2_
  - [x] 7.5 Apply accessibility requirements
    - Add labels for all controls, keyboard support, 4.5:1 contrast colors, and an `aria-live` region announcing the loaded summary
    - _Requirements: 10.1, 10.2, 10.3, 10.4_
  - [ ]* 7.6 Write example and accessibility tests for the UI
    - Cover text field, voice control visibility, loading indicator, editable fields, regenerate, description preserved on error, disclaimer placement, PDF date and disclaimer, and `jest-axe` checks
    - _Requirements: 1.1, 2.1, 2.3, 3.5, 5.1, 5.3, 6.3, 7.1, 9.3, 10.2, 10.4_

- [x] 8. Checkpoint - Application complete
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Prepare for submission
  - [x] 9.1 Add the README and deployment configuration
    - Document setup, the environment variable, the tool and AI acknowledgments, and deploy config that serves the app over HTTPS
    - _Requirements: 8.3, 8.4_
  - [ ]* 9.2 Review sample outputs manually
    - Run several sample symptom descriptions and check that summaries use only the user's facts and that questions are relevant
    - _Requirements: 3.3, 4.2_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "3.1", "3.3", "3.4", "5.1", "5.4", "5.6", "5.9", "5.11"] },
    { "id": 3, "tasks": ["3.2", "3.5", "5.2", "5.3", "5.5", "5.7", "5.8", "5.10", "5.12"] },
    { "id": 4, "tasks": ["3.6", "3.7"] },
    { "id": 5, "tasks": ["4", "6"] },
    { "id": 6, "tasks": ["7.1", "7.2", "7.4"] },
    { "id": 7, "tasks": ["7.3"] },
    { "id": 8, "tasks": ["7.5", "7.6"] },
    { "id": 9, "tasks": ["8"] },
    { "id": 10, "tasks": ["9.1", "9.2"] }
  ]
}
```
