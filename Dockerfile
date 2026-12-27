FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS deps
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.28.0 --activate
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS builder
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.28.0 --activate
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm exec prisma generate && pnpm run build && for d in node_modules/.pnpm/@prisma+client@*/node_modules/.prisma; do cp -rL "$d" node_modules/.prisma; done && mkdir -p /app/runner-deps/@prisma && cp -rL node_modules/prisma /app/runner-deps/prisma && for p in client engines engines-version debug; do if [ -e "node_modules/@prisma/$p" ]; then cp -rL "node_modules/@prisma/$p" "/app/runner-deps/@prisma/$p"; fi; done && for d in node_modules/.pnpm/@prisma+*/node_modules/@prisma/*; do cp -rL "$d" "/app/runner-deps/@prisma/$(basename "$d")"; done && chmod +x /app/runner-deps/prisma/build/index.js

FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
RUN rm -rf node_modules/@prisma node_modules/prisma node_modules/.prisma
COPY --from=builder /app/runner-deps/. ./node_modules/
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
RUN mkdir -p node_modules/.bin && ln -s ../prisma/build/index.js node_modules/.bin/prisma && chmod +x node_modules/prisma/build/index.js
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh && chown -R node:node /app

USER node

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/api/health || exit 1

EXPOSE 3000
ENTRYPOINT ["./docker-entrypoint.sh"]
