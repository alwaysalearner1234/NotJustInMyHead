import { useState } from "react";
import type { Summary } from "@advocate/shared";
import Disclaimer from "./components/Disclaimer";
import EmergencyNotice from "./components/EmergencyNotice";
import SummaryView from "./components/SummaryView";
import SymptomForm from "./components/SymptomForm";
import { requestSummary } from "./lib/api";
import { buildSummaryPdf } from "./lib/pdf";
import { detectUrgent } from "./lib/urgent";
import "./App.css";

export function App() {
  const [description, setDescription] = useState("");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [urgent, setUrgent] = useState(false);

  async function submit() {
    if (loading) return;
    setUrgent(detectUrgent(description));
    setLoading(true);
    setError(null);
    try {
      setSummary(await requestSummary(description));
    } catch (e) {
      // The description stays in state so the user can retry.
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function download() {
    if (summary) buildSummaryPdf(summary, new Date()).save("notjustinmyhead-summary.pdf");
  }

  const announcement = loading
    ? "Creating your summary…"
    : error
      ? `Error: ${error}`
      : summary
        ? "Your summary is ready"
        : "";

  return (
    <main>
      <h1>NotJustInMyHead</h1>
      <Disclaimer />
      {urgent && <EmergencyNotice />}
      <SymptomForm
        value={description}
        onChange={setDescription}
        onSubmit={submit}
        loading={loading}
        error={error ?? undefined}
      />
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true" data-testid="live-region">
        {announcement}
      </div>
      {loading && <p aria-hidden="true">Creating your summary…</p>}
      {error && !loading && (
        <button type="button" onClick={submit}>
          Retry
        </button>
      )}
      {summary && (
        <SummaryView
          summary={summary}
          onChange={setSummary}
          onRegenerate={submit}
          onDownload={download}
          loading={loading}
        />
      )}
    </main>
  );
}
