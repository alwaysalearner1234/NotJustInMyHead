import { SYSTEM_PROMPT, buildUserMessage } from "./prompt";

export const LLM_TIMEOUT_MS = 30_000;
const DEFAULT_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_MODEL = "gpt-4o-mini";

export class LlmTimeoutError extends Error {
  readonly code = "LLM_TIMEOUT" as const;
  constructor(message = "LLM request timed out") {
    super(message);
    this.name = "LlmTimeoutError";
  }
}

export class LlmFailedError extends Error {
  readonly code = "LLM_FAILED" as const;
  constructor(message = "LLM request failed") {
    super(message);
    this.name = "LlmFailedError";
  }
}

/**
 * Calls an OpenAI-compatible chat completions endpoint and returns the parsed
 * JSON content. Output is unvalidated; callers must validate the schema.
 * Error messages never include the API key or the description.
 */
export async function generateSummary(description: string): Promise<unknown> {
  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) throw new LlmFailedError("LLM_API_KEY is not configured");

  const baseUrl = (process.env.LLM_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const model = process.env.LLM_MODEL || DEFAULT_MODEL;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: buildUserMessage(description) },
        ],
      }),
    });

    if (!res.ok) throw new LlmFailedError(`LLM responded with status ${res.status}`);

    const data = (await res.json()) as {
      choices?: { message?: { content?: unknown } }[];
    };
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== "string") throw new LlmFailedError("LLM response had no content");

    try {
      return JSON.parse(content);
    } catch {
      // Not valid JSON: return raw so the route's schema validation rejects it as BAD_LLM_OUTPUT.
      return content;
    }
  } catch (err) {
    if (err instanceof LlmFailedError || err instanceof LlmTimeoutError) throw err;
    if (controller.signal.aborted || (err as Error)?.name === "AbortError") {
      throw new LlmTimeoutError();
    }
    throw new LlmFailedError();
  } finally {
    clearTimeout(timer);
  }
}
