import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { MAX_LENGTH, MIN_LENGTH } from "@advocate/shared";
import { validateDescription, remainingChars } from "../lib/validation";
import { appendTranscript, isSupported, start, stop } from "../lib/speech";
import "./SymptomForm.css";

export interface SymptomFormProps {
  value: string;
  onChange(v: string): void;
  onSubmit(): void;
  loading: boolean;
  error?: string | null;
}

export function SymptomForm({ value, onChange, onSubmit, loading, error }: SymptomFormProps) {
  const [validationMsg, setValidationMsg] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [micMsg, setMicMsg] = useState<string | null>(null);
  const supported = isSupported();

  // Latest text, so transcripts arriving between renders are not lost.
  const valueRef = useRef(value);
  valueRef.current = value;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => () => stop(), []);

  const remaining = remainingChars(value);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    const result = validateDescription(value);
    if (!result.ok) {
      setValidationMsg(
        result.reason === "TOO_SHORT"
          ? `Please add a bit more detail (at least ${MIN_LENGTH} characters) so we can build a useful summary.`
          : `Your description is too long. The maximum is ${MAX_LENGTH} characters.`,
      );
      return;
    }
    setValidationMsg(null);
    onSubmit();
  }

  function handleChange(v: string) {
    if (validationMsg) setValidationMsg(null);
    onChange(v);
  }

  function toggleVoice() {
    if (listening) {
      stop();
      setListening(false);
      return;
    }
    setMicMsg(null);
    setListening(true);
    start({
      onTranscript: (text) => {
        const next = appendTranscript(valueRef.current, text);
        valueRef.current = next;
        onChangeRef.current(next);
      },
      onError: (code) => {
        if (code === "not-allowed" || code === "service-not-allowed") {
          setMicMsg("Microphone access was denied, so voice input is unavailable. You can still type your symptoms.");
        } else if (code !== "aborted" && code !== "no-speech") {
          setMicMsg("Voice input isn't working right now. You can still type your symptoms.");
        }
      },
      onEnd: () => setListening(false),
    });
  }

  return (
    <form className="symptom-form" onSubmit={handleSubmit} noValidate>
      <label className="symptom-form__label" htmlFor="symptom-description">
        Describe your symptoms in your own words
      </label>
      <p className="symptom-form__hint" id="symptom-hint">
        When did they start? How often do they happen? How severe are they?
      </p>
      <textarea
        id="symptom-description"
        className="symptom-form__textarea"
        rows={8}
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        aria-describedby="symptom-hint"
        aria-invalid={validationMsg ? true : undefined}
        disabled={loading}
      />

      <div className="symptom-form__meta">
        {remaining !== null && (
          <span
            className={`symptom-form__counter${remaining < 0 ? " symptom-form__counter--over" : ""}`}
            aria-live="polite"
          >
            {remaining >= 0 ? `${remaining} characters remaining` : `${-remaining} characters over the limit`}
          </span>
        )}
      </div>

      {validationMsg && (
        <p className="symptom-form__message symptom-form__message--error" role="alert">
          {validationMsg}
        </p>
      )}
      {micMsg && (
        <p className="symptom-form__message symptom-form__message--info" role="status">
          {micMsg}
        </p>
      )}
      {error && (
        <p className="symptom-form__message symptom-form__message--error" role="alert">
          {error}
        </p>
      )}

      <div className="symptom-form__actions">
        {supported && (
          <button
            type="button"
            className={`symptom-form__voice${listening ? " symptom-form__voice--active" : ""}`}
            onClick={toggleVoice}
            aria-pressed={listening}
            disabled={loading}
          >
            {listening ? "Stop recording" : "🎤 Speak instead"}
          </button>
        )}
        <button type="submit" className="symptom-form__submit" disabled={loading}>
          {loading ? "Creating your summary…" : "Create my summary"}
        </button>
      </div>
    </form>
  );
}

export default SymptomForm;
