FROM node:20-alpine@sha256:fb4cd12c85ee03686f6af5362a0b0d56d50c58a04632e6c0fb8363f609372293

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.28.0 --activate
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY prisma ./prisma
RUN pnpm exec prisma generate

COPY worker ./worker
COPY lib ./lib
COPY tsconfig.json ./tsconfig.json
RUN chown -R node:node /app

USER node

# No HTTP port to probe; busybox pgrep matches the tsx worker process.
# The [s] trick keeps the healthcheck shell itself from matching.
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD pgrep -f "worker/src/index.t[s]" >/dev/null || exit 1

CMD ["pnpm", "exec", "tsx", "worker/src/index.ts"]
