/** Thin wrapper around the browser Web Speech API. */

export interface SpeechCallbacks {
  /** Called with each finalized chunk of transcribed text. */
  onTranscript: (text: string) => void;
  /** Called with the error code, e.g. 'not-allowed' when the microphone is denied. */
  onError?: (error: string) => void;
  /** Called when recognition ends (stopped, errored, or timed out). */
  onEnd?: () => void;
}

interface RecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort?(): void;
}

type RecognitionCtor = new () => RecognitionLike;

function getCtor(): RecognitionCtor | undefined {
  if (typeof window === 'undefined') return undefined;
  const w = window as any;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? undefined;
}

let active: RecognitionLike | null = null;

export function isSupported(): boolean {
  return getCtor() !== undefined;
}

export function start(callbacks: SpeechCallbacks): void {
  const Ctor = getCtor();
  if (!Ctor) {
    callbacks.onError?.('not-supported');
    callbacks.onEnd?.();
    return;
  }
  stop();
  const rec = new Ctor();
  rec.continuous = true;
  rec.interimResults = false;
  rec.lang = typeof navigator !== 'undefined' && navigator.language ? navigator.language : 'en-US';

  rec.onresult = (event: any) => {
    for (let i = event.resultIndex ?? 0; i < event.results.length; i++) {
      const result = event.results[i];
      if (result.isFinal) {
        const text = String(result[0]?.transcript ?? '').trim();
        if (text) callbacks.onTranscript(text);
      }
    }
  };
  rec.onerror = (event: any) => {
    callbacks.onError?.(String(event?.error ?? 'unknown'));
  };
  rec.onend = () => {
    if (active === rec) active = null;
    callbacks.onEnd?.();
  };

  active = rec;
  try {
    rec.start();
  } catch {
    active = null;
    callbacks.onError?.('start-failed');
    callbacks.onEnd?.();
  }
}

export function stop(): void {
  const rec = active;
  active = null;
  if (rec) {
    try {
      rec.stop();
    } catch {
      /* already stopped */
    }
  }
}

/**
 * Pure. Result always starts with `existing` and ends with `transcript`.
 * A single space is inserted only when neither side already provides whitespace.
 */
export function appendTranscript(existing: string, transcript: string): string {
  if (existing === '' || transcript === '') return existing + transcript;
  if (/\s$/.test(existing) || /^\s/.test(transcript)) return existing + transcript;
  return `${existing} ${transcript}`;
}
