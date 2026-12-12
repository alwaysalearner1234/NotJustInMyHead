import { MIN_LENGTH, MAX_LENGTH, WARN_THRESHOLD } from "@advocate/shared";

export type DescriptionValidation =
  | { ok: true }
  | { ok: false; reason: "TOO_SHORT" | "TOO_LONG" };

export function validateDescription(text: string): DescriptionValidation {
  if (text.length > MAX_LENGTH) return { ok: false, reason: "TOO_LONG" };
  if (text.trim().length < MIN_LENGTH) return { ok: false, reason: "TOO_SHORT" };
  return { ok: true };
}

export function remainingChars(text: string): number | null {
  return text.length > WARN_THRESHOLD ? MAX_LENGTH - text.length : null;
}
