import { board } from "./board.js";
import type { DesignStore } from "./designs.js";
import { device, summarizeBanks } from "./fpga.js";
import type { Pin } from "./pins.js";

/**
 * The SILIQON API as one pure function. The Express server (index.ts) and the
 * Cloudflare Worker (../worker/index.ts) both answer through it, so local and
 * production behave the same; api.test.ts checks both data paths.
 */

export interface ApiData {
  pins: Pin[];
  designs: DesignStore;
}

export interface ApiResult {
  status: number;
  body: unknown;
  headers?: Record<string, string>;
}

/** Sent with every API answer, and by Express with every page. */
export const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

/**
 * Policy for the pages. Fonts come from Google Fonts; React style attributes need
 * 'unsafe-inline' for styles only. Cloudflare serves the same value from
 * client/public/_headers (api.test.ts keeps the two equal).
 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  "media-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

/** Reference data changes only with a deploy: let browsers and the edge cache it briefly. */
const CACHE = "public, max-age=300";

export function handleApi(data: ApiData, method: string, url: URL): ApiResult {
  if (method !== "GET" && method !== "HEAD") {
    return { status: 405, body: { error: "Method not allowed" }, headers: { Allow: "GET, HEAD" } };
  }
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const { pins, designs } = data;
  const ok = (body: unknown, cache = true): ApiResult => ({ status: 200, body, headers: cache ? { "Cache-Control": CACHE } : undefined });

  switch (path) {
    case "/api/health":
      return ok({ ok: true, service: "siliqon", pins: pins.length }, false);
    case "/api/board":
      return ok(board);
    case "/api/fpga":
      return ok({ ...device, banks: summarizeBanks(pins) });
    case "/api/pins": {
      const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
      const group = (url.searchParams.get("group") ?? "").trim();
      const result = pins.filter(
        (p) => (!group || p.group === group) && (!q || p.signal.toLowerCase().includes(q) || p.location.toLowerCase().includes(q)),
      );
      return ok({ total: result.length, pins: result });
    }
    case "/api/pins/groups": {
      const counts = new Map<string, number>();
      for (const p of pins) counts.set(p.group, (counts.get(p.group) ?? 0) + 1);
      return ok([...counts].map(([name, count]) => ({ name, count })));
    }
    case "/api/designs":
      return ok(designs.list());
  }

  const design = path.match(/^\/api\/designs\/([^/]+)$/);
  if (design) {
    const id = decodeURIComponent(design[1]);
    const found = designs.get(id);
    return found ? ok(found) : { status: 404, body: { error: `Unknown design '${id}'` } };
  }
  return { status: 404, body: { error: "Not found" } };
}
