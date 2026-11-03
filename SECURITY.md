# Security Policy

SILIQON is an FPGA gaming project for the Terasic DE2-115 by Antonios Saliba. The simulator runs entirely in your
browser. The parts that face the internet are the website and its read-only API on Cloudflare Workers, the GitHub
Actions workflows, and the container image published to GitHub Packages.

## Supported versions
| Version | Supported |
|---|---|
| `main` and the live site (deployed from `main`) | ✅ |
| version tags (`site-v*`, `verilog-v*`) | ❌ snapshots, not patched |
| container image `ghcr.io/ajsaliba/siliqon:latest` / `:main` | ✅ rebuilt from `main` on every push |
| container image version tags (`:0.2.0`, `:sha-…`) | ❌ fixed on purpose; use `:latest` or the next version |

Only the latest `main` is maintained and receives security fixes. A fix is never back-ported to an older tag.

## Reporting a vulnerability
**Please do NOT report security vulnerabilities through public GitHub issues, pull requests or discussions.**

Report privately instead:
- **Email:** antonios.saliba1@gmail.com, with `SECURITY` in the subject line.
- **GitHub:** if the repository is public, "Report a vulnerability" under the **Security** tab (private vulnerability
  reporting) is the preferred channel.

### What to include
- A description of the vulnerability and its possible impact
- Steps to reproduce it (URLs, requests, commands), and the commit, site URL or image tag you tested
- The affected component (the site, the API or Worker, a workflow, the container image, a dependency)
- Any fix or mitigation you have found

### Response timeline
- **Acknowledgment:** within 3 days of your report
- **Initial assessment:** within 1 week
- **Fix:** depends on severity. A leaked secret is revoked immediately; a critical issue is fixed before other work.

### What to expect
- You receive an acknowledgment of your report.
- We work with you to understand and confirm the issue.
- We keep you informed of the progress toward a fix.
- You are credited in the fix commit, unless you prefer to stay anonymous.

## Security considerations
### Secrets
- The only secrets are the repository's `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (GitHub Actions secrets).
  The token is the "Edit Cloudflare Workers" template limited to one account. Never commit a token; `.env` files are
  git-ignored and kept out of the container build (`.dockerignore`).
- Pull requests from forks never receive the secrets (GitHub's rule for `pull_request`), so fork code never runs with
  the Cloudflare token: their preview deploy is skipped.
- A leaked token: revoke it in the Cloudflare dashboard (My Profile → API Tokens), create a new one, update the secret.

### Website and API (`client/`, `server/`)
- The API is **read-only**: `GET`/`HEAD` only (`405` otherwise), no user input is stored, no accounts, no cookies.
- Inputs are only the query string and the design id; the id must match `[A-Za-z0-9_-]+`, so a path such as
  `../server` cannot reach the filesystem (tested).
- Every page and answer carries a **content security policy** (scripts only from the site itself; styles and fonts also
  from Google Fonts; no framing), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, a strict referrer policy
  and a permissions policy that turns off camera, microphone and location. Cloudflare sends the same set from
  `client/public/_headers`; a test keeps it equal to `server/src/api.ts`.
- The simulator runs in the browser on data the site ships; it executes no uploaded code.

### Container image (`docker/`)
- Two-stage build: compilers and dev dependencies stay in the build stage. The final image has Node, Express and the
  built files, runs as the unprivileged `node` user, needs no writable filesystem (CI runs it `--read-only` with
  `no-new-privileges`) and has a health check.
- The image is published only after it passed its test, and only from `main` or a version tag.

### GitHub Actions
- Every workflow starts with `permissions: contents: read`; a job asks for more only where it needs it (posting the
  preview comment, publishing the package, creating Releases, adding labels).
- The labeler uses `pull_request_target` but never checks out or runs PR code.
- PR titles, descriptions and branch names reach scripts through environment variables, never pasted into a command.
- `actionlint` + `shellcheck` check every workflow; Dependabot updates the actions and the base image monthly.

### Dependencies
- Versions are pinned in `package-lock.json` and installed with `npm ci`. `security.yml` runs `npm audit` on every
  lockfile change and every Monday (runtime packages at "moderate", everything at "high").
- `undici` is overridden to 7.30.1: Wrangler 4.152.0 depends on 7.29.1, which has known advisories (a build tool only;
  nothing ships to users). Remove the override when Wrangler depends on a fixed version.

## Scope
**In scope:** the website and API (live site and `npm start`), the Cloudflare Worker and its configuration, the
workflows, the container image, the dependencies we pin.

**Out of scope:** vulnerabilities in Cloudflare, GitHub, Google Fonts or the DE2-115 hardware itself; denial of service
by request volume against the live site (Cloudflare's own protections apply); findings that need a compromised
maintainer machine.

## Best practices for contributors
- Never put a token, password or private key in code, a commit, an issue or a PR; use GitHub secrets.
- A new external resource (font, image host, script) must be added to the content security policy in **both** places;
  prefer bundling it instead.
- A new API endpoint stays read-only and validates every input; add a test for a hostile input.
- Run `npm audit` after changing dependencies, and note any accepted advisory in the PR.
