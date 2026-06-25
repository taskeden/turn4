// This file is overwritten by the build:vercel script (esbuild bundles server/app.ts here).
// It must exist in the repo so Vercel registers it as a serverless function.
export default async function handler(req, res) {
  res.status(503).send("Build in progress");
}
