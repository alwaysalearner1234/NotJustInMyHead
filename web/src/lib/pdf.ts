import { jsPDF } from "jspdf";
import type { Summary } from "@advocate/shared";
import { DISCLAIMER } from "./disclaimer";

const MARGIN = 40;
const MAX_FONT = 11;
const MIN_FONT = 3;
const FONT_STEP = 0.5;
const LINE_FACTOR = 1.25;

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/**
 * Lays out the summary at the given base font size. When `draw` is false the
 * document is only used for measuring. Returns the y position after the last line.
 */
function layout(doc: jsPDF, summary: Summary, date: Date, base: number, draw: boolean): number {
  const width = doc.internal.pageSize.getWidth() - MARGIN * 2;
  let y = MARGIN;

  const write = (text: string, size: number, style: "normal" | "bold", indent = 0) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    const lines: string[] = doc.splitTextToSize(text, width - indent);
    const lh = size * LINE_FACTOR;
    for (const line of lines) {
      y += lh;
      if (draw) doc.text(line, MARGIN + indent, y - size * 0.25);
    }
  };
  const gap = (n: number) => {
    y += n;
  };
  const heading = (text: string) => {
    gap(base * 0.6);
    write(text, base * 1.15, "bold");
    gap(base * 0.15);
  };

  write("NotJustInMyHead - Appointment Summary", base * 1.7, "bold");
  write(`Generated: ${formatDate(date)}`, base * 0.9, "normal");

  heading("Chief concern");
  write(summary.chiefConcern, base, "normal");

  heading("Symptom timeline");
  summary.timeline.forEach((t, i) => {
    write(`${i + 1}. ${t.symptom}`, base, "bold");
    write(
      `Onset: ${t.onset} | Duration: ${t.duration} | Frequency: ${t.frequency} | Severity: ${t.severity}`,
      base * 0.9,
      "normal",
      12,
    );
  });

  heading("Key details");
  summary.keyDetails.forEach((d) => write(`- ${d}`, base, "normal", 6));

  heading("Questions to ask my doctor");
  summary.suggestedQuestions.forEach((q, i) => write(`${i + 1}. ${q}`, base, "normal", 6));

  gap(base * 0.8);
  write(DISCLAIMER, base * 0.8, "normal");

  return y;
}

/** Builds a one-page PDF, shrinking the font until the content fits. */
export function buildSummaryPdf(summary: Summary, date: Date): jsPDF {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const limit = doc.internal.pageSize.getHeight() - MARGIN;

  let size = MAX_FONT;
  while (size > MIN_FONT && layout(doc, summary, date, size, false) > limit) {
    size -= FONT_STEP;
  }
  // Drawing never adds a page, so the document always has exactly one page.
  layout(doc, summary, date, size, true);
  return doc;
}
