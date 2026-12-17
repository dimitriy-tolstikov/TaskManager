FROM node:20-alpine

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.28.0 --activate
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY prisma ./prisma
RUN pnpm exec prisma generate

COPY worker ./worker

CMD ["pnpm", "exec", "tsx", "worker/src/index.ts"]
