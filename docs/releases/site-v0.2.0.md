# Site v0.2.0: redesign, video hero, Cloudflare Workers, CI and a container package · current version

**Tag:** `site-v0.2.0` · **Date:** 2026-11-02 (tag pushed 2026-11-03) · **Commit:** `662ada4` (branch `feat/site-v0.2.0`) · **Track:** site (`client/`, `server/`)

**This is the current version of the site** and its first tagged release. v0.1.0, the first build (board simulator,
DE2-115 documentation, pin explorer, FPGA page and the Express API), was never committed on its own; its code is part of
this release, and everything below is what changed on top of it. Decisions D5–D15
([`docs/knowledge/implementation-decisions.md`](../knowledge/implementation-decisions.md)).

## Changes since v0.1.0
- **One typeface (D5).** Manrope for every piece of text; data such as pins and codes uses its tabular figures.
  Only code listings (the Verilog viewer, the LCD's live text) stay monospace (JetBrains Mono) so columns line up.
  Headings went from weight 300 to 600.
- **Interface clean-up (D6).** Sentence-case labels and buttons instead of tracked uppercase, no decorative glows,
  no full stops at the end of headings, no made-up reading times on the home page cards. Square corners and one blue
  accent stay.
- **New logo.** A chip die with its pin-1 corner chamfered, holding the Q of the name, beside a bold wordmark; the
  favicon matches. The "DE2-115 Digital Twin" line under the name is gone.
- **Header.** One row: links, and an "Open simulator" button. On the home page it floats transparently over the video
  and turns solid on scroll. On phones the links fold into a full-screen menu (Escape closes it, the page behind does
  not scroll).
- **Video hero (D7).** The home page opens on a 10-second seamless loop at 1920 × 1080: an engineer writing Verilog,
  hands typing, a logic simulation, the FPGA on its board and a silicon die. It is cut from five stills generated with
  Figma AI for this site (`client/scripts/hero-frames/`) by `client/scripts/render_hero.py`. It doesn't autoplay for
  visitors who prefer reduced motion, and has a pause button. Below it: headline, two buttons, and four counting stats.
- **Motion.** Sections fade up as they scroll into view, the hero text and stats animate in, pages fade between
  sections, links get a growing underline and buttons a sliding arrow. All of it is off under "reduce motion".
- **Fix: the mobile menu opens (D8).** The header's `backdrop-filter` made it the containing block of the fixed menu
  panel, which collapsed to zero height. The blur now lives on its own layer behind the header.
- **Cloudflare Workers (D9, D10).** The API became one pure function (`server/src/api.ts`) that both the Express server
  and a Cloudflare Worker (`server/worker/index.ts`) answer through. The Worker gets the pin list and the designs
  bundled at build time; Cloudflare serves the built site itself. `npm run cf:deploy` deploys, every PR gets a preview
  URL, every merge into `main` deploys to production (`.github/workflows/deploy-site.yml`).
- **Security headers (D11).** A content security policy and `nosniff` / `DENY` / referrer / permissions headers on
  every page and API answer, from Express and from Cloudflare (`client/public/_headers`); a test keeps the two equal.
  The API answers only `GET`/`HEAD` (405 otherwise) and lets browsers cache reference data for five minutes.
- **API tests.** `server/src/api.test.ts` (Node test runner): every endpoint and error, run against both the disk data
  (Express) and the bundled data (Worker), plus a check that both answer identically.
- **GitHub Actions (D12–D15).** CI, Cloudflare deploy, container image, security audit, workflow lint, PR format and
  project rules, area labels, weekly health, release notes and Dependabot; see
  [`docs/how-ci-works.md`](../how-ci-works.md).
- **Container package (D12).** `ghcr.io/ajsaliba/siliqon`: the site and API on Node 22 Alpine, non-root, read-only
  filesystem, health check; published only after the image passes its test.
- **Documentation.** README in the project's standard structure, `START_HERE.md`, `CONTRIBUTING.md`, `SECURITY.md`,
  `CODE_OF_CONDUCT.md`, and `docs/` (user guide, architecture, one how-it-works file per area, decisions, releases).

## Numbers before → after
| What | v0.1.0 | v0.2.0 |
|---|---|---|
| Tests | 15 (simulator) | 31 (15 simulator + 16 API) |
| Typefaces | 2 (Outfit, JetBrains Mono everywhere data appears) | 1 for text (Manrope) + monospace in code listings only |
| Hero | still board photo | 10 s video, 1920 × 1080, H.264, 4.4 MB |
| Deploy targets | `npm start` on a Node host | Cloudflare Workers (Worker bundle 54.7 KiB, 12.9 KiB gzip) · container image · Node host |
| GitHub workflows | 0 | 11 + Dependabot |

## Known limits
- **The board photo is Terasic's** (DE2-115 User Manual, Figure 2-1). Replace it, or get permission, before the site is
  deployed publicly; the Cloudflare deploy makes it public.
- The hero video's stills are 1536 × 864, scaled to 1080p: slightly soft on very large screens (the overlay hides most
  of it).
- The simulator runs TypeScript models of the designs, not the Verilog itself (unchanged since v0.1.0).
- Cloudflare deploys need the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`; until they exist
  the deploy jobs print a notice and pass.

**Compare:** first tagged release (no earlier tag).
