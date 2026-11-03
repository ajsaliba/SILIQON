# How the API works (`server/`)

A small read-only JSON API with the DE2-115's reference data: board specifications, the Cyclone IV E's resources and
I/O banks, the 525 assigned FPGA pins, and the Verilog designs with their sources. The site reads everything through it
(`client/src/lib/api.ts`). It runs in two places with the same code (D9):

| Where | Entry | Data comes from | Used for |
|---|---|---|---|
| **Node** (Express 5) | `server/src/index.ts` | the files on disk, read at start (pins) and on every request (designs, so Verilog edits show live) | `npm run dev`, `npm start`, the container image |
| **Cloudflare Worker** | `server/worker/index.ts` | `server/worker/generated/data.json`, bundled at build time (Workers have no filesystem) | production |

Both call `handleApi(data, method, url)` in `server/src/api.ts`, a pure function: request in, `{ status, body, headers }`
out. That is why local and production cannot drift, and why the tests can check both data paths without a server.

## Endpoints

All answer JSON, `GET` or `HEAD` only (anything else: `405` with `Allow: GET, HEAD`). Reference data carries
`Cache-Control: public, max-age=300`; `/api/health` is never cached.

| Endpoint | Returns |
|---|---|
| `GET /api/health` | `{ ok: true, service: "siliqon", pins: 525 }` |
| `GET /api/board` | board specifications (DE2-115 User Manual §2.2): FPGA, configuration, memory, I/O counts, connectivity, clocks |
| `GET /api/fpga` | EP4CE115F29C7: part-number decode, resources, configuration schemes, and per-bank I/O use on the DE2-115 (`banks`, computed from the pins) |
| `GET /api/pins?group=&q=` | `{ total, pins }`: every assigned pin (`signal`, `direction`, `location`, `bank`, `vrefGroup`, `ioStandard`, `group`), sorted by group then naturally by signal (`SW[2]` before `SW[10]`). `group` filters exactly; `q` is a case-insensitive substring of the signal or the ball (`pin_y2` also finds `PIN_Y21`) |
| `GET /api/pins/groups` | `[{ name, count }]`, one per peripheral group (Clocks, Slide Switches, LEDs, …) |
| `GET /api/designs` | the design manifests in `designs/` (no sources) |
| `GET /api/designs/:id` | one manifest plus `sources: [{ path, content }]`; `404` for an unknown or unsafe id (only `[A-Za-z0-9_-]`) |
| anything else under `/api` | `404 { error: "Not found" }` |

Every answer also carries `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
`Referrer-Policy: strict-origin-when-cross-origin` and a `Permissions-Policy` (`SECURITY_HEADERS`). Express adds the
content security policy to the pages it serves; on Cloudflare `client/public/_headers` does (D11).

## The files

| File | What |
|---|---|
| `src/api.ts` | `handleApi`, `SECURITY_HEADERS`, `CONTENT_SECURITY_POLICY` |
| `src/pins.ts` | `parsePins(csv)`: the Quartus export → pins with a peripheral `group` from the signal prefix (`GROUPS`, first match wins) |
| `src/designs.ts` | manifest types, the `DesignStore` interface, `staticDesigns()` (for bundled data), the safe-id pattern |
| `src/load.ts` | Node only: paths, `loadPins()`, `diskDesigns()` (reads `designs/` live), `readAllDesigns()` (for bundling) |
| `src/board.ts` · `src/fpga.ts` | board and device facts, with their sources (User Manual, Cyclone IV Device Handbook); `summarizeBanks()` |
| `src/index.ts` | the Express app: headers, `/api` → `handleApi`, the built site from `client/dist` with a fallback to `index.html` |
| `src/api.test.ts` | the tests (below) |
| `worker/index.ts` | the Cloudflare Worker |
| `scripts/bundle-data.ts` | writes `worker/generated/data.json` (git-ignored) |
| `wrangler.jsonc` · `tsconfig.worker.json` | Cloudflare configuration ([`how-site-works.md`](how-site-works.md#deploying-to-cloudflare)) · type check for the Worker with `@cloudflare/workers-types` |
| `data/pin_assignments.csv` | `DE2_115_pin_assignments.csv` from the DE2-115 System CD: **vendor data, never edited** (CI blocks edits) |

## Tests

```sh
npm test -w server        # tsx --test src/*.test.ts (Node's test runner)
```

16 tests. Every endpoint case runs twice: on the disk data (what Express serves) and on the bundled data (what the
Worker serves): health and pin count, filters and natural order, groups adding up, the eight banks, design list and
detail, unknown and path-traversal ids, 404 and 405, cache headers. Then: both data paths answer identically for every
endpoint, and `client/public/_headers` carries the same security headers and policy as `api.ts`.

## Adding an endpoint

1. Add a `case` (or a pattern) in `handleApi` in `src/api.ts`; keep it a pure function of `data` and the URL.
2. If it needs new data, add it to `ApiData`, load it in `src/index.ts` (Node) **and** bundle it in
   `scripts/bundle-data.ts` + `worker/index.ts` (Worker).
3. Add a test in `src/api.test.ts` (it runs on both data paths automatically) and the path to the "identical" list.
4. Add the type and a hook call in `client/src/lib/api.ts`; document it in the table above.

## Adding a design

Add `designs/<id>/design.json` + the Verilog: the Node server lists it at once; the Worker gets it at the next build
(`bundle-data` runs before every Cloudflare build). See [`how-designs-work.md`](how-designs-work.md).
