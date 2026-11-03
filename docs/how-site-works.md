# How the site works (`client/`)

The SILIQON website: a React + TypeScript + Tailwind single-page app built by Vite. It holds the home page, the board
simulator (`/simulator`, see [`how-simulator-works.md`](how-simulator-works.md)), the Cyclone IV E page (`/fpga`) and
the DE2-115 documentation (`/docs/<section>`, including the pin explorer and the Verilog designs). It reads its data
from the API ([`how-api-works.md`](how-api-works.md)). In production Cloudflare serves the built files and a Worker
answers `/api/*`.

## Run it

```sh
npm install
npm run dev            # API on :4000 + Vite on :5173 → http://localhost:5173 (Vite proxies /api to :4000)
npm run build          # client/dist (the site) + server/dist (the API)
npm start              # the built site and API together on PORT (default 4000)
npm run cf:dev         # the production setup in Cloudflare's runtime (workerd) at http://localhost:8787
```

## The pieces and why each exists

| Path | What | Why |
|---|---|---|
| `client/index.html` | page shell: fonts (Manrope, JetBrains Mono from Google Fonts), favicon, theme colour | one HTML file; React renders everything else |
| `client/src/main.tsx` · `App.tsx` | entry; routes, scroll-to-top on navigation, page fade (keyed by the first path segment, so docs topics keep their sidebar) | one place that lists every page |
| `client/src/index.css` | the design tokens (`@theme`: colours, fonts, easing, animations) and the shared utilities (`btn-*`, `eyebrow`, `label`, `link-arrow`, `container-page`, `chip`, …), scroll-reveal and reduced-motion rules, board hotspot styles | every page uses the same few utilities, so the look stays consistent |
| `client/src/pages/` | `Home` (video hero, entry cards, live board, FPGA band, peripherals, closing call to action) · `Simulator` · `Fpga` · `Docs` · `NotFound` | one file per route |
| `client/src/components/layout/` | `Navbar` (one row; transparent over the home video, solid on scroll; mobile menu) · `Footer` · `Logo` | on every page |
| `client/src/components/ui/` | `Reveal` (scroll reveal, `useInView`, `useCountUp`) · `BoardCrop` (a region of the board photo as an image) · `CodeBlock` (Verilog highlighting + copy) · `PinTable` | small reusable parts |
| `client/src/components/board/` · `sim/` | the board drawn on the photo, and the simulator's panels | [`how-simulator-works.md`](how-simulator-works.md) |
| `client/src/components/docs/` · `fpga/` · `client/src/data/` | documentation blocks, block diagram, pin explorer, test-design page, ball map; the documentation text (`docs.tsx`) and the board's component catalogue (`components.ts`) | the documentation is data, rendered by a few components |
| `client/src/lib/api.ts` | `useApi` (fetch with a per-session cache), API types | the only place that calls the API |
| `client/public/` | `board/de2-115-top.jpg` (the board photo), `hero/` (video + poster), `favicon.svg`, `_headers` (Cloudflare response headers) | served as-is |
| `client/scripts/` | `render_hero.py` + `hero-frames/` (the five stills) | rebuilds the hero video |

## Design rules

- **One typeface.** Manrope for all text (`--font-sans`); `font-mono` is mapped to Manrope too, with tabular figures, for
  data such as pins and hex values. Only code listings use `font-code` (JetBrains Mono): the `CodeBlock` and the LCD's
  live text, where columns must line up. Headings are semibold (600) with slightly tight tracking.
- **Labels in sentence case.** No tracked uppercase: `eyebrow` and `meta` are 13–14 px semibold blue, `label` is 13 px
  semibold ink for panel and table headings.
- **Colour.** Neutral ink scale, one blue accent (`brand-500` `#1c69d4`), dark `night` (`#111318`) for the hero, the FPGA
  band and the footer. Square corners everywhere.
- **No decoration for its own sake:** no glows, gradients only where they make text readable (the hero overlay), no full
  stops at the end of headings, no invented numbers.
- **Motion** uses one easing (`ease-out-quart`, `cubic-bezier(0.25, 1, 0.5, 1)`), 0.3–0.9 s. Sections use `<Reveal>`
  (fade up once when 12 % into view, optional stagger with `delay`); the hero uses `animate-rise` with delays; pages use
  `animate-fade`. Under `prefers-reduced-motion: reduce` every animation and transition is cut to 1 ms with no delay,
  revealed content is visible from the start, the counters show their final value and the hero video does not autoplay.
- **Header height is 72 px** (`HEADER_H` in `Navbar.tsx`). Sticky columns sit under it: the docs sidebar
  (`lg:top-[72px]`) and the simulator's side panel (`xl:top-[88px]`). On the home page the header is `fixed` over the
  hero; elsewhere it is `sticky`.
- **The mobile menu** is a `fixed` panel inside the header. The header itself must never get a `backdrop-filter`,
  `filter` or `transform`: any of them makes it the containing block of that panel, which then collapses to the header's
  72 px (D8). The blur lives on a separate layer behind the header content.

## The hero video

`client/public/hero/hero.mp4`: 10 s, 1920 × 1080, 30 fps, H.264, no audio, ~4.4 MB, `+faststart`; `hero-poster.jpg`
is its first frame. Five shots of 2 s each (engineer writing Verilog → hands typing → logic simulation → FPGA → silicon
die), each with a slow push or pull, joined by 0.7 s crossfades, and the last fades back into the first so the loop has
no seam. The stills were generated with Figma AI (gpt-image-2.5) for this site, composed to leave the left third dark
for the headline.

```sh
cd client
pip install pillow numpy imageio-ffmpeg
python scripts/render_hero.py scripts/hero-frames public/hero
```

To change a shot, replace its still in `scripts/hero-frames/` (16:9, keep the file name) and re-run. To use real
footage, replace `hero.mp4` and `hero-poster.jpg` at the same paths: muted, short, loopable, under ~6 MB. The `Hero`
component in `pages/Home.tsx` plays it muted and looped, starts it only without reduced motion, and shows a pause
button (WCAG 2.2.2).

## Checks (CI)

`ci.yml` type-checks, tests, builds and starts the built server, then calls `/`, a deep link (`/docs/lcd`) and the
hero video, and checks the content security policy is sent. `deploy-site.yml` uploads a preview of every PR. Details
in [`how-ci-works.md`](how-ci-works.md).

## Deploying to Cloudflare

Production runs on **Cloudflare Workers with static assets** (D10, configuration `server/wrangler.jsonc`):

- Cloudflare serves `client/dist` (the built site) from its edge network. Unknown paths get `index.html`
  (`not_found_handling: single-page-application`), so a refresh on `/docs/lcd` works.
- Only `/api/*` runs the Worker (`run_worker_first`), `server/worker/index.ts`, which answers through the same
  `handleApi` as the Express server on data bundled at build time.
- Response headers for the static files come from `client/public/_headers` (security headers + CSP; long caching for
  `/assets/*`, whose names carry a content hash).

> [!WARNING]
> **Before the first public deploy:** the board photo (`client/public/board/de2-115-top.jpg`, also used by the
> simulator and the page images) is Terasic's, from the DE2-115 User Manual. Replace it with your own photo of the
> board, or get Terasic's permission. Everything else on the site is the project's own (the hero stills were generated
> for it).

### One-time setup (repo owner)

1. A Cloudflare account (the free plan is enough). Dashboard → **Workers & Pages** once, to choose the account's
   `workers.dev` subdomain.
2. **API token:** Dashboard → My Profile → API Tokens → Create Token → template **"Edit Cloudflare Workers"** → limit
   it to your account → no IP filtering (GitHub's runners change IPs) → create, copy.
3. **Account ID:** Dashboard → Workers & Pages → Account ID (right-hand side).
4. GitHub → the repository → Settings → Secrets and variables → Actions → **New repository secret**:
   `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
5. **First deploy** (creates the Worker; previews can only be added to an existing Worker): Actions → **Deploy site** →
   Run workflow, or locally `npx wrangler login` then `npm run cf:deploy`.
6. The site is at `https://siliqon.<your-subdomain>.workers.dev`. Add it as the repository **variable** `SITE_URL` so
   the weekly health check watches it.

From then on every PR gets `https://pr-<number>-siliqon.<subdomain>.workers.dev` (a comment on the PR links it), and
every merge into `main` goes live.

### What gets uploaded

`npm run cf:deploy` = build the site (`client/dist`), bundle the API data (`server/scripts/bundle-data.ts` →
`server/worker/generated/data.json`: the pin CSV and every design with its Verilog), then `wrangler deploy`: the Worker
(~55 KiB, ~13 KiB gzip) and the static files (the largest is the hero video, 4.4 MB, well under Cloudflare's 25 MiB per
file).

### Settings in `server/wrangler.jsonc`

| Setting | Value | Why |
|---|---|---|
| `name` | `siliqon` | the Worker and the first part of its URL |
| `main` | `worker/index.ts` | the API |
| `compatibility_date` | `2026-10-01` | pins the runtime behaviour; move it forward on purpose |
| `assets.directory` · `binding` | `../client/dist` · `ASSETS` | the built site |
| `assets.not_found_handling` | `single-page-application` | client-side routes load on refresh |
| `assets.run_worker_first` | `["/api/*"]` | only the API costs a Worker invocation |
| `workers_dev` · `preview_urls` | `true` · `true` | the `workers.dev` URL and per-PR preview URLs |
| `observability.enabled` | `true` | request logs in the dashboard (Workers → siliqon → Logs) |

To serve a custom domain, add it in the dashboard (Workers → siliqon → Settings → Domains & Routes); nothing in the
code changes.

### Roll back

Dashboard → Workers → siliqon → **Deployments** → pick an earlier version → Deploy. Or locally
`npx wrangler rollback -c server/wrangler.jsonc`. Then revert the commit on `main`, or the next merge deploys it again.

### Other hosts

- **A Node host** (Render, Railway, a VM): `npm ci && npm run build && npm start` (`PORT` sets the port). The Express
  server serves the site and the API, with the same headers.
- **A container platform** (Kubernetes, Fly.io, Cloud Run, Azure Container Apps): the published image
  `ghcr.io/ajsaliba/siliqon` ([`how-containers-work.md`](how-containers-work.md)).

## Common tasks

| Task | Where |
|---|---|
| Change a colour, font or spacing used everywhere | `client/src/index.css` (`@theme` and the utilities) |
| Add a page | `client/src/pages/` + a `<Route>` in `App.tsx` + a link in `Navbar.tsx` / `Footer.tsx` |
| Add or edit a documentation topic | `client/src/data/docs.tsx` (`DOC_GROUPS`) |
| Animate a new section in | wrap it in `<Reveal>` (stagger siblings with `delay={i * 90}`) |
| Change the hero text or stats | `Hero` and `HERO_STATS` in `client/src/pages/Home.tsx` |
| Change the logo | `client/src/components/layout/Logo.tsx` and `client/public/favicon.svg` |
| Load a new external resource (font, image host, script) | add its origin to `CONTENT_SECURITY_POLICY` in `server/src/api.ts` **and** `client/public/_headers` (a test keeps them equal) |

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| The page is blank in production, the console shows "Refused to load …" | a new external origin is not in the content security policy; add it in both places (above) |
| A page shows "Pin data comes from the SILIQON API server" | the API is not running: `npm run dev` starts both; in production check `/api/health` |
| The mobile menu button does nothing visible | something gave the header a `backdrop-filter`/`filter`/`transform` (D8); move it to a child layer |
| The hero shows only the poster | autoplay was blocked or reduced motion is on; the play button starts it |
| `npm run cf:deploy` asks to log in | run `npx wrangler login` once, or set `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` |
| A PR has no preview comment | the secrets are missing, the PR is from a fork, or the Worker was never deployed once (step 5 above) |
