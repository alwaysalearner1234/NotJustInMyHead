// Bundles the Express app into one CommonJS file so the Vercel function needs no
// runtime resolution of workspace packages, .ts files or ESM/CJS interop.
import { build } from "esbuild";

await build({
  entryPoints: ["server/vercelHandler.ts"],
  outfile: "server/bundle/handler.cjs",
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node18",
  logLevel: "warning",
});
console.log("Wrote server/bundle/handler.cjs");
