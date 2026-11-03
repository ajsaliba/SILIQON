/**
 * API tests (Node's test runner: `npm test -w server`). Every case runs against
 * both data paths: the disk the Express server reads, and the bundled copy the
 * Cloudflare Worker gets (same shape as worker/generated/data.json).
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { CONTENT_SECURITY_POLICY, handleApi, SECURITY_HEADERS, type ApiData } from "./api.js";
import { staticDesigns } from "./designs.js";
import { diskDesigns, loadPins, PINS_CSV, readAllDesigns, repoRoot } from "./load.js";
import { parsePins } from "./pins.js";

const node: ApiData = { pins: loadPins(), designs: diskDesigns() };
const worker: ApiData = { pins: parsePins(readFileSync(PINS_CSV, "utf8")), designs: staticDesigns(readAllDesigns()) };

const get = (data: ApiData, path: string, method = "GET") => handleApi(data, method, new URL(path, "http://localhost"));

for (const [name, data] of [["node (disk)", node], ["worker (bundled)", worker]] as const) {
  describe(`API, ${name}`, () => {
    test("health reports every assigned pin", () => {
      const r = get(data, "/api/health");
      assert.equal(r.status, 200);
      assert.deepEqual(r.body, { ok: true, service: "siliqon", pins: 525 });
    });

    test("pins: all, by group, by search", () => {
      const all = get(data, "/api/pins").body as { total: number };
      assert.equal(all.total, 525);
      const sw = get(data, "/api/pins?group=Slide%20Switches").body as { total: number; pins: { signal: string }[] };
      assert.equal(sw.total, 18);
      assert.equal(sw.pins[2].signal, "SW[2]"); // natural order: SW[2] before SW[10]
      const bySignal = get(data, "/api/pins?q=clock_50").body as { pins: { signal: string; location: string }[] };
      assert.deepEqual(
        bySignal.pins.map((p) => [p.signal, p.location]),
        [["CLOCK_50", "PIN_Y2"]],
      );
      // Search is a substring match on signal or ball, case-insensitive: PIN_Y2 also finds PIN_Y21, PIN_Y22, …
      const byBall = get(data, "/api/pins?q=pin_y2").body as { pins: { location: string }[] };
      assert.ok(byBall.pins.length > 1 && byBall.pins.every((p) => p.location.startsWith("PIN_Y2")));
    });

    test("pin groups add up to the total", () => {
      const groups = get(data, "/api/pins/groups").body as { count: number }[];
      assert.equal(
        groups.reduce((n, g) => n + g.count, 0),
        525,
      );
    });

    test("fpga: device facts and the eight I/O banks", () => {
      const fpga = get(data, "/api/fpga").body as { partNumber: string; banks: { bank: number }[] };
      assert.equal(fpga.partNumber, "EP4CE115F29C7");
      assert.deepEqual(
        fpga.banks.map((b) => b.bank),
        [1, 2, 3, 4, 5, 6, 7, 8],
      );
    });

    test("designs: list, detail with Verilog, unknown and unsafe ids", () => {
      const list = get(data, "/api/designs").body as { id: string; sources?: unknown }[];
      assert.ok(list.some((d) => d.id === "siliqon_test"));
      assert.ok(list.every((d) => d.sources === undefined), "the list carries manifests only");
      const detail = get(data, "/api/designs/siliqon_test").body as { sources: { content: string }[] };
      assert.match(detail.sources[0].content, /module siliqon_test/);
      assert.equal(get(data, "/api/designs/nope").status, 404);
      assert.equal(get(data, "/api/designs/..%2Fserver").status, 404);
    });

    test("unknown routes and other methods", () => {
      assert.equal(get(data, "/api/nothing").status, 404);
      const post = get(data, "/api/pins", "POST");
      assert.equal(post.status, 405);
      assert.equal(post.headers?.Allow, "GET, HEAD");
    });

    test("reference data is cacheable, health is not", () => {
      assert.match(get(data, "/api/pins").headers?.["Cache-Control"] ?? "", /max-age/);
      assert.equal(get(data, "/api/health").headers, undefined);
    });
  });
}

test("both data paths answer identically", () => {
  for (const path of ["/api/health", "/api/board", "/api/fpga", "/api/pins?group=LEDs", "/api/pins/groups", "/api/designs", "/api/designs/siliqon_test"]) {
    assert.deepEqual(get(worker, path), get(node, path), path);
  }
});

test("Cloudflare's _headers matches the server's security headers", () => {
  const file = readFileSync(join(repoRoot, "client", "public", "_headers"), "utf8");
  const rules = new Map(
    file
      .split(/\r?\n/)
      .filter((l) => /^\s+\S+:/.test(l))
      .map((l) => {
        const [k, ...v] = l.trim().split(":");
        return [k, v.join(":").trim()] as const;
      }),
  );
  assert.equal(rules.get("Content-Security-Policy"), CONTENT_SECURITY_POLICY);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) assert.equal(rules.get(k), v, k);
});
