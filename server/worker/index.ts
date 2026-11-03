/**
 * The Cloudflare Worker: the production version of the SILIQON server
 * (configuration in ../wrangler.jsonc, guide in docs/how-site-works.md).
 *
 * Cloudflare serves the built site (client/dist) from its edge network itself;
 * this Worker only runs for /api/* ("run_worker_first") and answers through the
 * same handleApi as the Express server, on data bundled at build time.
 * Security headers for the static files come from client/public/_headers.
 */
import { handleApi, SECURITY_HEADERS, type ApiData } from "../src/api";
import { staticDesigns, type DesignDetail } from "../src/designs";
import { parsePins } from "../src/pins";
import bundled from "./generated/data.json";

interface Env {
  /** The static files of client/dist, bound by the "assets" block in wrangler.jsonc. */
  ASSETS: Fetcher;
}

// Parsed once per isolate, then reused by every request it serves.
const data: ApiData = {
  pins: parsePins(bundled.pinsCsv),
  designs: staticDesigns(bundled.designs as DesignDetail[]),
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      const result = handleApi(data, request.method, url);
      const headers = new Headers({ ...SECURITY_HEADERS, ...result.headers, "Content-Type": "application/json; charset=utf-8" });
      return new Response(request.method === "HEAD" ? null : JSON.stringify(result.body), { status: result.status, headers });
    }
    // Not reached in production (only /api/* runs the Worker first), but keeps `wrangler dev` complete.
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
