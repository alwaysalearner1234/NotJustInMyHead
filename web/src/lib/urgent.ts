/** Lowercase phrases that indicate a possible emergency (Requirement 7.2). */
export const URGENT_KEYWORDS: readonly string[] = [
  "chest pain",
  "chest tightness",
  "can't breathe",
  "cannot breathe",
  "difficulty breathing",
  "trouble breathing",
  "shortness of breath",
  "severe bleeding",
  "heavy bleeding",
  "coughing up blood",
  "suicidal",
  "suicide",
  "want to die",
  "kill myself",
  "fainting",
  "fainted",
  "passed out",
  "unconscious",
  "stroke",
  "face drooping",
  "slurred speech",
  "sudden weakness",
  "seizure",
  "overdose",
  "anaphylaxis",
];

/** Returns true when the text contains any urgent keyword (case-insensitive substring match). */
export function detectUrgent(text: string): boolean {
  const normalized = text.replace(/[\u2018\u2019]/g, "'").toLowerCase();
  return URGENT_KEYWORDS.some((keyword) => normalized.includes(keyword));
}
