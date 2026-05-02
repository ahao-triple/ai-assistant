FROM node:22-alpine AS base
WORKDIR /app
RUN corepack enable

COPY package.json pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/package.json
COPY packages/shared/package.json ./packages/shared/package.json

RUN pnpm install --filter api... --ignore-scripts

COPY . .

RUN pnpm --filter api prisma:generate
RUN pnpm --filter api build

EXPOSE 3000

CMD ["sh", "-c", "pnpm --filter api prisma:generate && pnpm --filter api exec prisma db push && pnpm --filter api start"]
