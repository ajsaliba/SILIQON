# STATUS — where we are (read this first after a break)

Updated 2026-11-02. Current versions: `site-v0.2.0`, `verilog-v0.1.0` ([`../releases/README.md`](../releases/README.md)).

## Done
- Site: home page with a 10 s video hero, simulator, Cyclone IV E page, full DE2-115 documentation, pin explorer, the
  test-design page; one typeface, sentence-case interface, motion with reduced-motion support, mobile menu fixed.
- Simulator: power, configuration (EPCS64/JTAG, SW19), switches, keys, LEDs, 7-segment, LCD (HD44780), VGA, IR remote,
  Inspector, I/O monitor, Verilog viewer; 15 tests.
- API: one `handleApi` for Express and the Cloudflare Worker; security headers and CSP; 16 tests.
- Verilog: `siliqon_test` bring-up design with its TypeScript model.
- Delivery: Cloudflare Workers configuration and deploy workflow (preview per PR, production on merge); container image
  with build → test → publish to GitHub Packages.
- Automation: 11 workflows + Dependabot, PR rules and format scripts, templates.
- Documentation: README, START_HERE, CONTRIBUTING, SECURITY, CODE_OF_CONDUCT, `docs/` (guide, architecture, six
  how-it-works files, decisions, assumptions, releases, logs).

## Waiting on the repo owner
1. **Commit and push** this work (nothing after the initial commit is on GitHub yet), then tag `site-v0.2.0` and
   `verilog-v0.1.0` on the merge commit and push the tags (Releases and the `0.2.0` image follow).
2. **Cloudflare secrets** `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`, then the first production deploy, then the
   repository variable `SITE_URL` ([`../how-site-works.md`](../how-site-works.md#deploying-to-cloudflare)).
3. **The board photo** is Terasic's: replace it or get permission **before** the first public deploy.
4. Branch protection on `main` with the required checks ([`../how-ci-works.md`](../how-ci-works.md#recommended-github-settings-one-time-by-the-repo-owner)).

## Next
- The game: the two-player arithmetic battle in Verilog (ALU, IR controls, timers, VGA graphics) and its model.
- A design picker in the simulator, so more than one design can be loaded.
- Compile `siliqon_test` in Quartus and run it on a board; record resource use and timing in the next release notes.
- Bundle the fonts (removes Google Fonts from the CSP).

## Traps learned
- A `backdrop-filter` (or `filter`/`transform`) on an element makes it the containing block of its `position: fixed`
  children: the mobile menu collapsed to the header's height (D8).
- Workers have no filesystem: anything the API reads must be bundled (`bundle-data.ts`) — and added there when new data
  appears.
- npm 11 lists an `overrides` entry as "invalid" in `npm ls` inside workspaces; `npm ci` installs it correctly.
