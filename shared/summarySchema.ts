import { z } from "zod";
import { MAX_QUESTIONS, MAX_TIMELINE_ENTRIES, MIN_QUESTIONS } from "./limits.js";

export const NOT_SPECIFIED = "not specified";

export const TimelineEntrySchema = z.object({
  symptom: z.string(),
  onset: z.string(),
  duration: z.string(),
  frequency: z.string(),
  severity: z.string(),
});

export const SummarySchema = z.object({
  chiefConcern: z.string(),
  timeline: z.array(TimelineEntrySchema).min(1).max(MAX_TIMELINE_ENTRIES),
  keyDetails: z.array(z.string()),
  suggestedQuestions: z.array(z.string()).min(MIN_QUESTIONS).max(MAX_QUESTIONS),
});

export type TimelineEntry = z.infer<typeof TimelineEntrySchema>;
export type Summary = z.infer<typeof SummarySchema>;

const TIMELINE_FIELDS = ["onset", "duration", "frequency", "severity"] as const;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * Fills missing (undefined, null, or blank string) timeline fields with
 * "not specified". Present values are unchanged. Non-object input is returned
 * as is so schema validation can reject it.
 */
export function normalizeSummary(raw: unknown): unknown {
  if (!isRecord(raw) || !Array.isArray(raw.timeline)) return raw;
  const timeline = raw.timeline.map((entry) => {
    if (!isRecord(entry)) return entry;
    const out: Record<string, unknown> = { ...entry };
    for (const f of TIMELINE_FIELDS) {
      const v = out[f];
      if (v === undefined || v === null || (typeof v === "string" && v.trim() === "")) {
        out[f] = NOT_SPECIFIED;
      }
    }
    return out;
  });
  return { ...raw, timeline };
}

/** Normalizes then validates; returns a zod safe-parse result. */
export function parseSummary(raw: unknown) {
  return SummarySchema.safeParse(normalizeSummary(raw));
}
