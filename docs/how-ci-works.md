# How CI works (GitHub Actions)

Every workflow lives in `.github/workflows/`. GitHub runs them on its own Ubuntu machines. Their results appear as the
checks on each pull request, and as runs in the repository's **Actions** tab. Decisions D12–D15
([`knowledge/implementation-decisions.md`](knowledge/implementation-decisions.md)).

## Why we have it

The site, the simulator, the API and the Verilog have to keep agreeing with each other: a Verilog change needs its
TypeScript model, the Express server and the Cloudflare Worker must answer the same, and a deploy must never ship a
build that does not start. CI checks all of that on every pull request, so `main` stays green and deployable no matter
who pushes, and it does the deploys and releases so nobody has to run them by hand.

## The workflows

| File | When | What it does | A red ❌ means |
|---|---|---|---|
| `ci.yml` | every PR into `main`, every push to `main` (not for docs-only changes), by hand | `npm ci` → `npm run typecheck` (client, server, Worker) → `npm test` (15 Vitest simulator tests + 16 API tests) → `npm run build` → starts the **built** server and calls `/api/health`, a design, `/`, a deep link and the hero video, and checks the CSP header → `npm run cf:check` (the Worker bundles; dry run, no account needed); uploads **`site-build`** | the step name says which: a TypeScript error, a failing test (the log names it), a build error, a server that does not start or answers without its headers, or a Worker that does not bundle |
| `deploy-site.yml` | PRs into `main` touching `client/`, `server/`, `designs/` or the lockfile (opened, updated, reopened); merges into `main` touching them; by hand | Cloudflare Workers (D10). **preview** (PRs): tests → `npm run cf:preview -- pr-<n>` → the PR gets a comment with its own preview URL (edited on each push). **production** (merge/manual): type check + tests → `npm run cf:deploy` → checks the live `/api/health` and `/simulator`; URL in the run summary and the `production` environment. Needs repository secrets `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`; without them (or on fork PRs) it prints a notice and passes | Cloudflare refused the upload: token expired, missing "Workers Scripts: Edit", wrong account id, or (preview) the Worker does not exist yet. Fix the secret, re-run |
| `containers.yml` | PRs/pushes touching `docker/`, `compose.yaml`, `client/`, `server/`, `designs/` or the lockfile; tags `site-v*`; by hand | the container image (D12, [`how-containers-work.md`](how-containers-work.md)). **build:** `docker/siliqon.Dockerfile`, saved as an artifact. **test:** runs it read-only, waits for the health check, calls the API and pages, checks the headers and that it is not root. **publish** (not on PRs): the tested image pushed to GitHub Packages `ghcr.io/ajsaliba/siliqon` with tags `latest`/`main`, `sha-<commit>`, and the version of a `site-v*` tag | build: the Dockerfile fails (same with `docker build` locally). test: unhealthy, a URL failed, or it runs as root (last step prints the logs). publish: the package does not give this repo "Write" access |
| `security.yml` | PRs/pushes changing a `package.json` or the lockfile; Mondays 05:00 UTC; by hand | `npm audit --omit=dev --audit-level=moderate` (what ships) and `npm audit --audit-level=high` (build tools too) on `package-lock.json` | a pinned package has a known vulnerability: the log names package, version, advisory and the first fixed version. Bump it, run the tests, note it in the PR |
| `workflow-lint.yml` | PRs changing `.github/workflows/`, `labeler.yml` or `dependabot.yml` | `actionlint` (+ `shellcheck` on every `run:` script) on all workflow files | a workflow file is wrong (bad key, expression, action input, or a shell mistake): the log shows file:line |
| `pr-checks.yml` | every PR | runs `scripts/ci_pr_checks.mjs` (below) | a hard project rule is broken |
| `pr-format.yml` | every PR, again when its title or description is edited | runs `scripts/ci_pr_format.mjs`: title `type(scope): summary` (it becomes the squash commit on `main`), description fills **What / Why / How it was tested** from `.github/pull_request_template.md` | fix the title or description on GitHub; the check re-runs by itself |
| `label.yml` + `.github/labeler.yml` | every PR (`pull_request_target`, so Dependabot PRs get labels too; it never runs PR code) | adds area labels (`area: simulator`, `area: board`, `area: site`, `area: api`, `area: verilog`, `cloudflare`, `containers`, `docs`, `ci/tooling`) from the changed paths | — |
| `weekly.yml` | Mondays 04:00 UTC, or by hand | type check + tests + build on today's runner image; bundle and video sizes; outdated packages (informational); the live site's `/api/health` and a deep link when the repository variable `SITE_URL` is set; all in the run summary | something broke without a push (runner image, Node patch), or the live site is down |
| `release-notes.yml` | a change under `docs/releases/` pushed to `main` or a `chore/release*` branch, or by hand | creates or updates one GitHub Release per `docs/releases/<tag>.md` whose tag exists (title = the file's first line); `docs/releases/LATEST` names the "Latest" one | `gh` refused a release (the log names the tag) |
| `.github/dependabot.yml` | monthly | one PR bumping the versions of the actions above, one PR bumping the container base image. npm packages are *not* auto-bumped (on purpose, in their own PR; `weekly.yml` lists what is outdated) | — |

## The project-rule check (`scripts/ci_pr_checks.mjs`)

It compares the PR branch with `main` (`git diff main...HEAD`, three dots = only what *this branch* changed).

**Errors** (block the PR):

1. A Verilog file `designs/<id>/*.v` changed but `client/src/sim/designs/` did not. The simulator runs the TypeScript
   model, so the two must change together ([`how-designs-work.md`](how-designs-work.md)).
2. `server/data/pin_assignments.csv` was edited or deleted (vendor data from the DE2-115 System CD).
3. A `designs/<id>/design.json` is missing, not valid JSON, lacks `name`/`description`/`topLevel`/`files`/`uses`, or
   lists a file that does not exist.
4. A changed file is over 10 MB.

**Warnings** (yellow notes, never blocking): branch name without a type prefix (`feat/ fix/ docs/ ci/ chore/ …`); more
than ~400 changed lines (lockfile, images, video and hero frames not counted); an area changed without its
`docs/how-*-works.md`; a package version bumped without a notes file in `docs/releases/`.

Run it yourself before pushing:

```sh
node scripts/ci_pr_checks.mjs                 # committed changes against origin/main
node scripts/ci_pr_checks.mjs --uncommitted   # also what you have not committed yet
```

## The PR format check (`scripts/ci_pr_format.mjs`)

- **Title** `type(scope): summary`, at most 72 characters, no final period. Types: `feat fix perf refactor test docs
  build ci chore style revert`; scope optional, lower case (`sim`, `board`, `site`, `api`, `verilog`, `cloudflare`,
  `ci`, …). Example: `feat(sim): PS/2 keyboard`. GitHub's default title (the branch name) fails.
- **Description** with the three sections of the template, each with text (the template's hints are HTML comments and
  don't count). Dependabot PRs are checked on the title format only.

```sh
node scripts/ci_pr_format.mjs --title "feat(sim): PS/2 keyboard" --body-file body.md
```

## Running the CI steps locally

```sh
npm ci
npm run typecheck
npm test
npm run build
PORT=4310 npm start                      # then open http://localhost:4310 (the smoke test calls it like this)
npm run cf:check                         # the Worker bundles (dry run)
npm audit --omit=dev --audit-level=moderate && npm audit --audit-level=high
docker build -f docker/siliqon.Dockerfile -t siliqon:local .   # the container job
```

## What CI deliberately does not do

- **Run the Verilog.** Quartus is not available on GitHub's runners and the simulator does not interpret Verilog; CI
  checks the TypeScript model (`client/src/sim/sim.test.ts`) and that Verilog and model change together.
- **Browser tests.** The pages are checked by the smoke test (they load and carry their headers), not clicked through
  in a browser; check interactions by hand and put screenshots in the PR.
- **Deploy from forks.** Fork PRs never receive the Cloudflare secrets, so they never get a preview.
- **Auto-update npm packages.** Bumps are deliberate (see Dependabot above).

## Recommended GitHub settings (one-time, by the repo owner)

- Settings → Branches → add a rule for `main`: *Require a pull request* + *Require status checks to pass* → select
  **Type check + tests + build**, **Project rules**, **Title + description** and **Test image**. With these required,
  `main` can't be broken by a direct push or a red PR.
- Settings → Secrets and variables → Actions: secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`
  ([`how-site-works.md`](how-site-works.md#deploying-to-cloudflare)); variable `SITE_URL` once the site is live.
- Settings → Environments: `production` is created by the first deploy; add required reviewers there if a merge
  should not go live without a second look.
