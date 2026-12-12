import cors from "cors";
import express from "express";
import { generateSummary } from "./llmClient";
import { requestLogger, type LogSink } from "./logger";
import { createRateLimiter, type RateLimiter } from "./rateLimiter";
import { createSummaryRouter, type GenerateFn } from "./routes/summary";

export interface CreateAppOptions {
  generate?: GenerateFn;
  rateLimiter?: RateLimiter;
  logSink?: LogSink;
  now?: () => number;
}

export function createApp(options: CreateAppOptions = {}) {
  const app = express();
  app.use(requestLogger(options.logSink));
  app.use(cors());
  app.use(express.json({ limit: "64kb" }));
  app.use(
    createSummaryRouter({
      generate: options.generate ?? generateSummary,
      rateLimiter: options.rateLimiter ?? createRateLimiter({ limit: 10, windowMs: 60000 }),
      now: options.now,
    }),
  );
  return app;
}

if (process.argv[1] && import.meta.url?.endsWith(process.argv[1].replace(/\\/g, "/"))) {
  const port = Number(process.env.PORT ?? 3001);
  createApp().listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
}
