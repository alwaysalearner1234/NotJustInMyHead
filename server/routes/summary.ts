import { Router } from "express";
import { MAX_LENGTH, MIN_LENGTH, parseSummary } from "@advocate/shared";
import { LlmFailedError, LlmTimeoutError } from "../llmClient";
import type { RateLimiter } from "../rateLimiter";

export type GenerateFn = (description: string) => Promise<unknown>;

export interface SummaryRouteDeps {
  generate: GenerateFn;
  rateLimiter: RateLimiter;
  now?: () => number;
}

function fail(
  res: import("express").Response,
  status: number,
  code: string,
  message: string,
): void {
  res.status(status).json({ error: { code, message } });
}

export function createSummaryRouter(deps: SummaryRouteDeps): Router {
  const router = Router();
  const now = deps.now ?? Date.now;

  router.post("/api/summary", async (req, res) => {
    const clientId = req.ip ?? "unknown";
    if (!deps.rateLimiter.allow(clientId, now())) {
      fail(res, 429, "RATE_LIMITED", "Too many requests. Please wait a minute and try again.");
      return;
    }

    const description: unknown = req.body?.description;
    if (
      typeof description !== "string" ||
      description.trim().length < MIN_LENGTH ||
      description.length > MAX_LENGTH
    ) {
      fail(
        res,
        400,
        "INVALID_INPUT",
        `Description must be between ${MIN_LENGTH} and ${MAX_LENGTH} characters.`,
      );
      return;
    }

    let raw: unknown;
    try {
      raw = await deps.generate(description);
    } catch (err) {
      if (err instanceof LlmTimeoutError) {
        fail(res, 504, "LLM_TIMEOUT", "The summary service took too long. Please try again.");
      } else if (err instanceof LlmFailedError) {
        fail(res, 502, "LLM_FAILED", "The summary service failed. Please try again.");
      } else {
        fail(res, 502, "LLM_FAILED", "The summary service failed. Please try again.");
      }
      return;
    }

    const parsed = parseSummary(raw);
    if (!parsed.success) {
      fail(res, 502, "BAD_LLM_OUTPUT", "The summary could not be generated in a valid format. Please try again.");
      return;
    }
    res.status(200).json(parsed.data);
  });

  return router;
}
