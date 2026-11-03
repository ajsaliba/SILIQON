# How the container works (Docker, GitHub Packages)

SILIQON ships as one container image, published as a GitHub Package of this repository (D12):

| Image | Built from | Runs |
|---|---|---|
| `ghcr.io/ajsaliba/siliqon` | `docker/siliqon.Dockerfile` | the built site and the Express API on Node 26 (Alpine), port 8080 (the `0.2.0` image: Node 22) |

## Why a container

Cloudflare is the production host ([`how-site-works.md`](how-site-works.md#deploying-to-cloudflare)). The image is for
everything else: running the exact site of a commit or version with no Node setup, a demo on a machine without
internet access to Cloudflare, or any container platform (Kubernetes, Cloud Run, Fly.io, Azure Container Apps).

## Run it

```sh
# The published package (needs `docker login ghcr.io` while the package is private, see below)
docker run --rm -p 8080:8080 ghcr.io/ajsaliba/siliqon:latest        # → http://localhost:8080
docker run --rm -p 8080:8080 ghcr.io/ajsaliba/siliqon:0.2.0         # a fixed version (tag site-v0.2.0)

# Or build from your checkout
docker compose up --build                                          # compose.yaml, same port
docker build -f docker/siliqon.Dockerfile -t siliqon:local .
```

`PORT` changes the port inside the container (`-e PORT=3000 -p 3000:3000`).

## How the image is built

Two stages:

1. **`build`** (`node:26-alpine`): copies the three `package.json` files and the lockfile first (so the dependency layer
   is reused until a package changes), `npm ci`, copies the source, `npm run build` (`client/dist` + `server/dist`).
2. **final** (`node:26-alpine`): `npm ci --omit=dev --workspace server` (only Express), then copies `server/dist`,
   `server/data`, `designs/` and `client/dist` to the paths the server resolves from its own location
   (`server/src/load.ts`). `NODE_ENV=production`, `PORT=8080`.

It runs as the unprivileged `node` user, needs no writable filesystem (`compose.yaml` and CI run it `--read-only` with
`no-new-privileges`), and has a `HEALTHCHECK` on `/api/health`. `.dockerignore` keeps `node_modules`, build output, git
history, docs, secrets (`.env*`) and the System CD archive out of the build.

## How the package is published (`.github/workflows/containers.yml`)

1. **build** the image with Buildx (layers cached in the GitHub Actions cache), labelled with
   `org.opencontainers.image.source` (that label links the package to this repository), saved as an artifact.
2. **test** the saved image: run it read-only, wait until Docker reports it healthy, call `/api/health`, a design,
   `/` and `/simulator`, check the security headers, check it does not run as root.
3. **publish** (not on pull requests) the *same* image file that passed, re-tagged:

| Event | Tags |
|---|---|
| push to `main` | `latest`, `main`, `sha-<7 chars>` |
| tag `site-vX.Y.Z` | `X.Y.Z`, `sha-<7 chars>` |
| run by hand on a branch | `<branch>`, `sha-<7 chars>` |

Pin `sha-…` or a version for something that must not change; `latest` follows `main`.

## Private packages

A package of a private repository is private. To pull it: create a GitHub token (classic) with `read:packages`, then
`echo <token> | docker login ghcr.io -u <github-user> --password-stdin`. On Kubernetes, put the same credentials in an
image pull secret:

```sh
kubectl create secret docker-registry ghcr --docker-server=ghcr.io --docker-username=<github-user> --docker-password=<token>
```

To make the package public (only with the team's agreement): GitHub → your profile → Packages → `siliqon` → Package
settings → Change visibility.

If **publish** fails with "denied": Package settings → Manage Actions access → add this repository with the **Write**
role (needed once if the package was first created outside this workflow).

## Updates

Dependabot opens one PR a month that bumps the `node:<major>-alpine` base image in `docker/` (it moved 22 → 26 on
2026-11-03, after `site-v0.2.0`); `containers.yml` builds and tests the bumped
image on that PR before anything is published.
