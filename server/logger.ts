import type { NextFunction, Request, Response } from "express";

export interface LogEntry {
  method: string;
  path: string;
  status: number;
  durationMs: number;
}

export type LogSink = (line: string) => void;

/**
 * Writes one line containing only method, path, status and duration.
 * Only these four fields are accepted, so request/response content cannot be logged.
 * The path has any query string removed.
 */
export function log(entry: LogEntry, sink: LogSink = console.log): void {
  const path = String(entry.path).split("?")[0];
  sink(`${entry.method} ${path} ${entry.status} ${Math.round(entry.durationMs)}ms`);
}

/** Express middleware that logs method, path, status and duration when a response finishes. */
export function requestLogger(sink: LogSink = console.log) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const start = process.hrtime.bigint();
    res.on("finish", () => {
      const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
      log({ method: req.method, path: req.originalUrl, status: res.statusCode, durationMs }, sink);
    });
    next();
  };
}
