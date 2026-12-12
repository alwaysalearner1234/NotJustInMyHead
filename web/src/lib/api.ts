import { parseSummary, type Summary } from "@advocate/shared";

export type ApiErrorCode =
  | "INVALID_INPUT"
  | "RATE_LIMITED"
  | "LLM_FAILED"
  | "LLM_TIMEOUT"
  | "BAD_LLM_OUTPUT"
  | "NETWORK"
  | "UNKNOWN";

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
}

const MESSAGES: Record<ApiErrorCode, string> = {
  INVALID_INPUT: "Your description should be between 20 and 5000 characters. Please adjust it and try again.",
  RATE_LIMITED: "Too many requests. Please wait a minute and try again.",
  LLM_FAILED: "We couldn't create your summary right now. Please try again.",
  LLM_TIMEOUT: "The summary took too long to create. Please try again.",
  BAD_LLM_OUTPUT: "We couldn't create a valid summary this time. Please try again.",
  NETWORK: "We couldn't reach the server. Check your connection and try again.",
  UNKNOWN: "Something went wrong. Please try again.",
};

export function messageForCode(code: string): string {
  return MESSAGES[code as ApiErrorCode] ?? MESSAGES.UNKNOWN;
}

/** Optional API origin for deployments where the server is hosted separately (VITE_API_BASE). Empty by default. */
const API_BASE: string = (
  ((import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE ?? "")
).replace(/\/+$/, "");

/** POSTs the description to /api/summary and returns a validated Summary. */
export async function requestSummary(description: string): Promise<Summary> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/summary`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description }),
    });
  } catch {
    throw new ApiError("NETWORK", MESSAGES.NETWORK);
  }

  let body: unknown;
  try {
    body = await res.json();
  } catch {
    body = undefined;
  }

  if (!res.ok) {
    const raw = (body as { error?: { code?: unknown } } | undefined)?.error?.code;
    const code = typeof raw === "string" && raw in MESSAGES ? (raw as ApiErrorCode) : "UNKNOWN";
    throw new ApiError(code, MESSAGES[code]);
  }

  const parsed = parseSummary(body);
  if (!parsed.success) {
    throw new ApiError("BAD_LLM_OUTPUT", MESSAGES.BAD_LLM_OUTPUT);
  }
  return parsed.data;
}
