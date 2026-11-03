#!/usr/bin/env node
/**
 * PR format check (.github/workflows/pr-format.yml). Standard library only.
 *
 *   Title        `type(scope): summary` – it becomes the squash-merge commit on main. At most 72 characters, no
 *                final period. Types: feat fix perf refactor test docs build ci chore style revert. Scope optional,
 *                lower case (sim, board, site, api, verilog, cloudflare, ci, …). Example: `feat(sim): PS/2 keyboard`.
 *   Description  the three sections of .github/pull_request_template.md – What / Why / How it was tested – each with
 *                text (the template's hints are HTML comments and don't count).
 *   Dependabot   title format only: its generated titles can be long and the bot cannot shorten them.
 *
 * In CI the PR arrives in the env vars PR_TITLE, PR_BODY, PR_AUTHOR. Locally:
 *   node scripts/ci_pr_format.mjs --title "feat(sim): PS/2 keyboard" --body-file body.md
 */
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

const TYPES = ["feat", "fix", "perf", "refactor", "test", "docs", "build", "ci", "chore", "style", "revert"];
const TITLE = new RegExp(`^(${TYPES.join("|")})(\\([a-z0-9][a-z0-9/-]*\\))?!?: \\S`);
const MAX_TITLE = 72;
const SECTIONS = ["What", "Why", "How it was tested"];

const { values } = parseArgs({
  options: { title: { type: "string" }, "body-file": { type: "string" }, author: { type: "string" } },
});
const title = (values.title ?? process.env.PR_TITLE ?? "").trim();
const body = values["body-file"] ? readFileSync(values["body-file"], "utf8") : (process.env.PR_BODY ?? "");
const author = values.author ?? process.env.PR_AUTHOR ?? "";
const bot = author === "dependabot[bot]";

const errors = [];

if (!TITLE.test(title)) {
  errors.push(
    `Title "${title}" is not \`type(scope): summary\`. Types: ${TYPES.join(", ")}. Example: feat(sim): PS/2 keyboard. ` +
      `GitHub's default title (the branch name) does not pass.`,
  );
}
if (!bot && title.length > MAX_TITLE) errors.push(`Title is ${title.length} characters; keep it at ${MAX_TITLE} or fewer.`);
if (!bot && title.endsWith(".")) errors.push("Title ends with a period; drop it (it becomes a commit subject).");

if (!bot) {
  const text = body.replace(/<!--[\s\S]*?-->/g, "").replace(/\r\n/g, "\n");
  for (const name of SECTIONS) {
    const m = text.match(new RegExp(`^##\\s+${name}\\s*$([\\s\\S]*?)(?=^##\\s|(?![\\s\\S]))`, "m"));
    if (!m) errors.push(`Description has no "## ${name}" section (use .github/pull_request_template.md).`);
    else if (!m[1].trim()) errors.push(`Section "## ${name}" is empty.`);
  }
}

if (errors.length) {
  for (const e of errors) console.log(`::error::${e}`);
  process.exit(1);
}
console.log(`PR format OK: "${title}"${bot ? " (Dependabot: title format only)" : ""}`);
