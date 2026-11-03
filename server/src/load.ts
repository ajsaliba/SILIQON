import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DESIGN_ID, type DesignDetail, type DesignManifest, type DesignStore } from "./designs.js";
import { parsePins, type Pin } from "./pins.js";

/** Node-only data loading. The Cloudflare Worker never imports this file. */

const here = dirname(fileURLToPath(import.meta.url));
export const serverRoot = resolve(here, "..");
export const repoRoot = resolve(serverRoot, "..");

export const PINS_CSV = join(serverRoot, "data", "pin_assignments.csv");
export const DESIGNS_DIR = join(repoRoot, "designs");

export function loadPins(csvPath = PINS_CSV): Pin[] {
  return parsePins(readFileSync(csvPath, "utf8"));
}

/**
 * Designs live in `<repo>/designs/<id>/` with a `design.json` manifest next to
 * their Verilog sources. Reading from disk on each request keeps edits live
 * while developing the Verilog.
 */
export function diskDesigns(root = DESIGNS_DIR): DesignStore {
  const manifest = (id: string): DesignManifest => ({ id, ...JSON.parse(readFileSync(join(root, id, "design.json"), "utf8")) });
  const ids = () =>
    existsSync(root)
      ? readdirSync(root, { withFileTypes: true })
          .filter((d) => d.isDirectory() && existsSync(join(root, d.name, "design.json")))
          .map((d) => d.name)
          .sort()
      : [];

  return {
    list: () => ids().map(manifest),
    get(id): DesignDetail | null {
      if (!DESIGN_ID.test(id) || !existsSync(join(root, id, "design.json"))) return null;
      const m = manifest(id);
      return { ...m, sources: m.files.map((path) => ({ path, content: readFileSync(join(root, id, path), "utf8") })) };
    },
  };
}

/** Every design with its sources, for bundling into the Worker. */
export function readAllDesigns(root = DESIGNS_DIR): DesignDetail[] {
  const store = diskDesigns(root);
  return store.list().map((m) => store.get(m.id)!);
}
