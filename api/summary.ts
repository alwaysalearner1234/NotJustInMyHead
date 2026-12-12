// Vercel serverless entry. The Express app (POST /api/summary) is pre-bundled into a
// single CommonJS file by `npm run build` (scripts/build-api.mjs).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const mod = require("../server/bundle/handler.cjs");

export default mod.default ?? mod;
