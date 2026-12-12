// Vercel serverless entry: reuses the Express app, which handles POST /api/summary.
import { createApp } from "../server/index";

export default createApp();
