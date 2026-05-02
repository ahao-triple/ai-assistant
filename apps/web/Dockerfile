FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable

COPY package.json pnpm-workspace.yaml ./
COPY apps/web/package.json ./apps/web/package.json
COPY packages/shared/package.json ./packages/shared/package.json

RUN pnpm install --filter web... --ignore-scripts

COPY . .

RUN pnpm --filter web build

EXPOSE 4173
CMD ["pnpm", "--filter", "web", "preview"]
