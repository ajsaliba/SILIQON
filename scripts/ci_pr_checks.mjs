#!/usr/bin/env node
/**
 * Project-rule checks for a PR (.github/workflows/pr-checks.yml). Standard library only.
 * Compares the branch with its base (`git diff base...HEAD`, three dots = only what this branch changed).
 *
 * Errors (block the PR):
 *   1. A Verilog design (designs/<id>/*.v) changed but its TypeScript model (client/src/sim/designs/) did not. The
 *      simulator runs the model, not the Verilog, so the two must change together (docs/how-designs-work.md).
 *   2. server/data/pin_assignments.csv edited or deleted. It is DE2_115_pin_assignments.csv from Terasic's System CD, vendor data.
 *   3. A design manifest (designs/<id>/design.json) is invalid or lists a Verilog file that does not exist.
 *   4. A changed file is larger than 10 MB (the hero video is ~4.4 MB; anything bigger belongs outside git).
 *
 * Warnings (never block): branch name without a type prefix; more than ~400 changed lines (lockfile, images, video and
 * generated files not counted); an area changed without its docs/how-*-works.md; a package version bumped without a
 * notes file in docs/releases/.
 *
 * Locally:
 *   node scripts/ci_pr_checks.mjs                    # committed changes against origin/main
 *   node scripts/ci_pr_checks.mjs --uncommitted      # also what is not committed yet (run before you commit)
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    base: { type: "string", default: "origin/main" },
    branch: { type: "string" },
    uncommitted: { type: "boolean", default: false },
  },
});

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).trim();
const lines = (s) => (s ? s.split("\n") : []);

const range = values.uncommitted ? [values.base] : [`${values.base}...HEAD`];
/** path → git status letter (A added, M modified, D deleted, R renamed, ?? untracked) */
const status = new Map(
  lines(git("diff", "--name-status", "--diff-filter=ACMRD", ...range)).map((l) => {
    const parts = l.split("	");
    return [parts[parts.length - 1], parts[0][0]];
  }),
);
if (values.uncommitted) for (const f of lines(git("ls-files", "--others", "--exclude-standard"))) status.set(f, "??");
const changed = new Set(status.keys());
const branch = values.branch ?? git("rev-parse", "--abbrev-ref", "HEAD");

const errors = [];
const warnings = [];
const touched = (re) => [...changed].some((f) => re.test(f));

// 1. Verilog without its model
const verilog = [...changed].filter((f) => /^designs\/[^/]+\/.+\.v$/.test(f));
if (verilog.length && !touched(/^client\/src\/sim\/designs\//)) {
  errors.push(
    `${verilog.join(", ")} changed but client/src/sim/designs/ did not: update the TypeScript model so the simulator ` +
      `behaves like the new Verilog (docs/how-designs-work.md).`,
  );
}

// 2. Vendor pin list
if (["M", "D", "R"].includes(status.get("server/data/pin_assignments.csv"))) {
  errors.push("server/data/pin_assignments.csv is the vendor pin list from the DE2-115 System CD; do not edit it.");
}

// 3. Design manifests (checked on the whole tree, not only changed files)
if (existsSync("designs")) {
  for (const id of readdirSync("designs", { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)) {
    const path = join("designs", id, "design.json");
    if (!existsSync(path)) {
      errors.push(`designs/${id}/ has no design.json manifest.`);
      continue;
    }
    let m;
    try {
      m = JSON.parse(readFileSync(path, "utf8"));
    } catch (e) {
      errors.push(`${path} is not valid JSON: ${e.message}`);
      continue;
    }
    for (const key of ["name", "description", "topLevel", "files", "uses"]) {
      if (m[key] === undefined) errors.push(`${path} is missing "${key}".`);
    }
    for (const file of m.files ?? []) {
      if (!existsSync(join("designs", id, file))) errors.push(`${path} lists ${file}, which does not exist.`);
    }
  }
}

// 4. Large files
for (const f of changed) {
  if (existsSync(f) && statSync(f).isFile() && statSync(f).size > 10 * 1024 * 1024) {
    errors.push(`${f} is ${(statSync(f).size / 1024 / 1024).toFixed(1)} MB; files over 10 MB do not belong in git.`);
  }
}

// Warnings
if (!/^(feat|fix|perf|refactor|test|docs|build|ci|chore|style|revert|dependabot)\//.test(branch)) {
  warnings.push(`Branch "${branch}" has no type prefix (feat/, fix/, docs/, ci/, chore/, …).`);
}

const UNCOUNTED = /(^|\/)package-lock\.json$|\.(png|jpe?g|gif|mp4|webm|svg|ico|csv)$|^client\/scripts\/hero-frames\//;
const numstat = lines(git("diff", "--numstat", ...range));
const size = numstat
  .map((l) => l.split("\t"))
  .filter(([, , f]) => f && !UNCOUNTED.test(f))
  .reduce((n, [a, d]) => n + (Number(a) || 0) + (Number(d) || 0), 0);
if (size > 400) warnings.push(`About ${size} changed lines: consider splitting the PR (lockfile, images and video not counted).`);

const DOCS = [
  [/^client\/src\/sim\//, "docs/how-simulator-works.md"],
  [/^client\/src\/(pages|components|index\.css|data)|^client\/index\.html|^client\/public\/hero\//, "docs/how-site-works.md"],
  [/^server\/(src|worker|wrangler\.jsonc)/, "docs/how-api-works.md"],
  [/^designs\//, "docs/how-designs-work.md"],
  [/^\.github\/workflows\//, "docs/how-ci-works.md"],
  [/^docker\/|^compose\.yaml$/, "docs/how-containers-work.md"],
];
for (const [re, doc] of DOCS) {
  if (touched(re) && !changed.has(doc)) warnings.push(`Files matching ${re} changed but ${doc} did not: does it still describe the code?`);
}

const versionBumped = ["package.json", "client/package.json", "server/package.json"].some(
  (f) => changed.has(f) && /^[-+]\s+"version":/m.test(git("diff", ...range, "--", f)),
);
if (versionBumped && !touched(/^docs\/releases\//)) {
  warnings.push("A package version changed but docs/releases/ did not: add the notes file for the new version.");
}

for (const w of warnings) console.log(`::warning::${w}`);
for (const e of errors) console.log(`::error::${e}`);
console.log(`${changed.size} changed file(s) on ${branch}: ${errors.length} error(s), ${warnings.length} warning(s).`);
process.exit(errors.length ? 1 : 0);
