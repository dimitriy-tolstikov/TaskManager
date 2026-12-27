FROM node:20-bookworm-slim@sha256:2cf067cfed83d5ea958367df9f966191a942351a2df77d6f0193e162b5febfc0 AS base
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json ./
COPY packages/mcp-server/package.json packages/mcp-server/
RUN npm ci

FROM base AS runner
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN chown -R node:node /app

USER node

# No HEALTHCHECK: the HTTP transport is still a skeleton that does not listen
# on 3100 (see transports/http.ts), and bookworm-slim ships no wget/curl.
EXPOSE 3100
CMD ["npx", "tsx", "packages/mcp-server/src/main.ts"]