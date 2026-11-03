import express from "express";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { CONTENT_SECURITY_POLICY, handleApi, SECURITY_HEADERS, type ApiData } from "./api.js";
import { diskDesigns, loadPins, repoRoot } from "./load.js";

/**
 * Node server: local development (behind Vite's proxy), `npm start` and the
 * container image. Production on Cloudflare runs ../worker/index.ts instead,
 * through the same handleApi.
 */
const data: ApiData = { pins: loadPins(), designs: diskDesigns() };

const app = express();
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.set(SECURITY_HEADERS);
  next();
});

app.use("/api", (req, res) => {
  const result = handleApi(data, req.method, new URL(req.originalUrl, "http://localhost"));
  res.status(result.status).set(result.headers ?? {}).json(result.body);
});

// In production the server also hosts the built React app.
const clientDist = join(repoRoot, "client", "dist");
if (existsSync(clientDist)) {
  app.use(express.static(clientDist, { setHeaders: (res) => res.setHeader("Content-Security-Policy", CONTENT_SECURITY_POLICY) }));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.setHeader("Content-Security-Policy", CONTENT_SECURITY_POLICY);
    res.sendFile(join(clientDist, "index.html"));
  });
}

const port = Number(process.env.PORT ?? 4000);
app.listen(port, () => {
  console.log(`SILIQON server listening on http://localhost:${port} (${data.pins.length} pins loaded)`);
});
