import type { Summary } from "@advocate/shared";

/** Returns a copy of the summary with one top-level field replaced. */
export function editField<K extends keyof Summary>(
  summary: Summary,
  field: K,
  value: Summary[K],
): Summary {
  return { ...summary, [field]: value };
}

/** Removes the question at index, preserving the order of the rest. Out-of-range index returns an unchanged copy. */
export function removeQuestion(summary: Summary, index: number): Summary {
  return {
    ...summary,
    suggestedQuestions: summary.suggestedQuestions.filter((_, i) => i !== index),
  };
}

/** Appends a question to the end of the list. */
export function addQuestion(summary: Summary, text: string): Summary {
  return {
    ...summary,
    suggestedQuestions: [...summary.suggestedQuestions, text],
  };
}
