/**
 * Bundles the API's data for the Cloudflare Worker, which has no filesystem:
 * the pin CSV text and every design with its Verilog sources go into
 * worker/generated/data.json (git-ignored). Runs before every Worker build
 * (`npm run cf:*` and `npm run typecheck -w server`).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PINS_CSV, readAllDesigns, serverRoot } from "../src/load.js";

const out = join(serverRoot, "worker", "generated");
mkdirSync(out, { recursive: true });

const designs = readAllDesigns();
const data = { pinsCsv: readFileSync(PINS_CSV, "utf8"), designs };
writeFileSync(join(out, "data.json"), JSON.stringify(data));
console.log(`worker/generated/data.json: pin CSV + ${designs.length} design(s) (${designs.map((d) => d.id).join(", ")})`);
