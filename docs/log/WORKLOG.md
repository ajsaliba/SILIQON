# WORKLOG — commit-level history

Newest first. One line per commit or work block: date · what · where. Long reasons go into
[`../knowledge/implementation-decisions.md`](../knowledge/implementation-decisions.md).

| Date | What | Where |
|---|---|---|
| 2026-11-02 | GitHub Actions (CI, Cloudflare deploy, containers, security, workflow lint, PR format and rules, labels, weekly health, release notes) + Dependabot, templates; PR scripts | `.github/`, `scripts/` |
| 2026-11-02 | Cloudflare Workers: API refactored into `handleApi` shared by Express and a Worker, data bundled at build time, `wrangler.jsonc`, `_headers`, security headers + CSP, API tests (16), `cors` removed, `undici` override (D9–D11, D14) | `server/`, `client/public/_headers`, `package.json` |
| 2026-11-02 | Container image `ghcr.io/ajsaliba/siliqon`: Dockerfile, compose, .dockerignore (D12) | `docker/`, `compose.yaml` |
| 2026-11-02 | Documentation in the standard structure; versions `site-v0.2.0`, `verilog-v0.1.0` (D13) | `README.md`, `START_HERE.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `docs/` |
| 2026-11-02 | Hero video from five Figma AI stills: compositor script, 10 s 1080p loop (D7) | `client/scripts/`, `client/public/hero/` |
| 2026-11-02 | Fix: mobile menu did not open (backdrop-filter on the header, D8) | `client/src/components/layout/Navbar.tsx` |
| 2026-11-02 | Redesign: Manrope everywhere, new logo, single-row header, video hero, motion, sentence-case labels (D5, D6) | `client/` |
| 2026-11-02 | First build (v0.1.0, not tagged): simulator, documentation, pin explorer, FPGA page, Express API, `siliqon_test` (D1–D4) | `client/`, `server/`, `designs/` |
| 2026-11-02 | Initial commit: README, licence | `a566b83` |
