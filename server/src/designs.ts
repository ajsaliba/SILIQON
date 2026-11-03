export interface DesignManifest {
  id: string;
  name: string;
  description: string;
  topLevel: string;
  /** Verilog source files, relative to the design folder. */
  files: string[];
  /** Board peripherals the design drives or reads. */
  uses: string[];
}

export interface DesignSource {
  path: string;
  content: string;
}

export type DesignDetail = DesignManifest & { sources: DesignSource[] };

/**
 * Where the API finds designs. Node reads `<repo>/designs/` on every request
 * (load.ts), so edits to the Verilog show up live; the Cloudflare Worker gets
 * a copy bundled at build time (staticDesigns).
 */
export interface DesignStore {
  list(): DesignManifest[];
  get(id: string): DesignDetail | null;
}

/** Design ids are folder names: letters, digits, `_` and `-` only. */
export const DESIGN_ID = /^[\w-]+$/;

/** A store over designs that were read ahead of time. */
export function staticDesigns(designs: DesignDetail[]): DesignStore {
  return {
    list: () => designs.map(({ sources: _sources, ...manifest }) => manifest),
    get: (id) => (DESIGN_ID.test(id) ? (designs.find((d) => d.id === id) ?? null) : null),
  };
}
