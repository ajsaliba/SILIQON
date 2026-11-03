# The SILIQON site as one container: the built React app + the Express API (docs/how-containers-work.md).
# Published by .github/workflows/containers.yml as ghcr.io/ajsaliba/siliqon.
#
#   docker build -f docker/siliqon.Dockerfile -t siliqon:local .
#   docker run --rm -p 8080:8080 siliqon:local        → http://localhost:8080
#
# Two stages: `build` has the compilers and dev dependencies; the final image has only Node, the server's runtime
# packages and the built files, and runs as the unprivileged `node` user.

FROM node:26-alpine AS build
WORKDIR /app
# Package files first, so the dependency layer is reused until a package*.json changes.
COPY package.json package-lock.json ./
COPY client/package.json client/
COPY server/package.json server/
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:26-alpine
ENV NODE_ENV=production \
    PORT=8080
WORKDIR /app
COPY package.json package-lock.json ./
COPY client/package.json client/
COPY server/package.json server/
# Runtime dependencies of the server workspace only (express); no client or build tooling.
RUN npm ci --omit=dev --workspace server --include-workspace-root=false --no-audit --no-fund \
    && npm cache clean --force
# The paths the server resolves from its own location (server/src/load.ts): server/dist, server/data, designs/,
# client/dist.
COPY --from=build /app/server/dist server/dist
COPY server/data server/data
COPY designs designs
COPY --from=build /app/client/dist client/dist

USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s CMD wget -qO- http://127.0.0.1:8080/api/health || exit 1
CMD ["node", "server/dist/index.js"]
