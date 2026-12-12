import { useState } from "react";
import type { Summary, TimelineEntry } from "@advocate/shared";
import { addQuestion, editField, removeQuestion } from "../lib/summaryReducer";
import "./SummaryView.css";

export interface SummaryViewProps {
  summary: Summary;
  onChange: (s: Summary) => void;
  onRegenerate: () => void;
  onDownload: () => void;
  loading: boolean;
}

const TIMELINE_FIELDS: { key: keyof TimelineEntry; label: string }[] = [
  { key: "symptom", label: "Symptom" },
  { key: "onset", label: "Onset" },
  { key: "duration", label: "Duration" },
  { key: "frequency", label: "Frequency" },
  { key: "severity", label: "Severity" },
];

export default function SummaryView({ summary, onChange, onRegenerate, onDownload, loading }: SummaryViewProps) {
  const [custom, setCustom] = useState("");

  const editTimeline = (i: number, key: keyof TimelineEntry, value: string) => {
    const timeline = summary.timeline.map((e, idx) => (idx === i ? { ...e, [key]: value } : e));
    onChange(editField(summary, "timeline", timeline));
  };

  const editDetail = (i: number, value: string) => {
    onChange(editField(summary, "keyDetails", summary.keyDetails.map((d, idx) => (idx === i ? value : d))));
  };

  const editQuestion = (i: number, value: string) => {
    onChange(
      editField(
        summary,
        "suggestedQuestions",
        summary.suggestedQuestions.map((q, idx) => (idx === i ? value : q)),
      ),
    );
  };

  const submitCustom = () => {
    const text = custom.trim();
    if (!text) return;
    onChange(addQuestion(summary, text));
    setCustom("");
  };

  return (
    <section className="summary-view" aria-label="Appointment summary">
      <h2 className="summary-view__title">Your summary</h2>

      <div className="summary-view__group">
        <label className="summary-view__label" htmlFor="sv-chief">
          Chief concern
        </label>
        <textarea
          id="sv-chief"
          className="summary-view__input"
          rows={2}
          value={summary.chiefConcern}
          onChange={(e) => onChange(editField(summary, "chiefConcern", e.target.value))}
        />
      </div>

      <h3 className="summary-view__heading">Symptom timeline</h3>
      {summary.timeline.map((entry, i) => (
        <fieldset className="summary-view__card" key={i}>
          <legend className="summary-view__legend">Symptom {i + 1}</legend>
          {TIMELINE_FIELDS.map(({ key, label }) => (
            <div className="summary-view__group" key={key}>
              <label className="summary-view__label" htmlFor={`sv-t${i}-${key}`}>
                {label}
              </label>
              <input
                id={`sv-t${i}-${key}`}
                className="summary-view__input"
                type="text"
                value={entry[key]}
                onChange={(e) => editTimeline(i, key, e.target.value)}
              />
            </div>
          ))}
        </fieldset>
      ))}

      <h3 className="summary-view__heading">Key details</h3>
      {summary.keyDetails.map((d, i) => (
        <div className="summary-view__group" key={i}>
          <label className="summary-view__label" htmlFor={`sv-d${i}`}>
            Key detail {i + 1}
          </label>
          <input
            id={`sv-d${i}`}
            className="summary-view__input"
            type="text"
            value={d}
            onChange={(e) => editDetail(i, e.target.value)}
          />
        </div>
      ))}

      <h3 className="summary-view__heading">Questions to ask your provider</h3>
      <ul className="summary-view__questions">
        {summary.suggestedQuestions.map((q, i) => (
          <li className="summary-view__question" key={i}>
            <input
              className="summary-view__input"
              type="text"
              aria-label={`Question ${i + 1}`}
              value={q}
              onChange={(e) => editQuestion(i, e.target.value)}
            />
            <button
              type="button"
              className="summary-view__button summary-view__button--secondary"
              onClick={() => onChange(removeQuestion(summary, i))}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>

      <div className="summary-view__question">
        <input
          className="summary-view__input"
          type="text"
          aria-label="Add your own question"
          placeholder="Add your own question"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submitCustom();
            }
          }}
        />
        <button
          type="button"
          className="summary-view__button summary-view__button--secondary"
          onClick={submitCustom}
          disabled={!custom.trim()}
        >
          Add
        </button>
      </div>

      <div className="summary-view__actions">
        <button
          type="button"
          className="summary-view__button summary-view__button--secondary"
          onClick={onRegenerate}
          disabled={loading}
        >
          Regenerate
        </button>
        <button type="button" className="summary-view__button summary-view__button--primary" onClick={onDownload}>
          Download PDF
        </button>
      </div>
    </section>
  );
}
