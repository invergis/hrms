# Multi-stage build for the NestJS API.
# Stage 1 installs everything and builds; stage 2 ships only what's needed to run.
FROM node:20-alpine AS builder
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@9.9.0 --activate

# Copy manifests first so Docker can cache the install layer.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps/api/package.json ./apps/api/
COPY packages/database/package.json ./packages/database/
COPY packages/shared/package.json ./packages/shared/

RUN pnpm install --frozen-lockfile

COPY packages ./packages
COPY apps/api ./apps/api

# Prisma client must be generated before the TypeScript build.
RUN pnpm --filter @invergis/database exec prisma generate
RUN pnpm --filter @invergis/api build

# ---

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN corepack enable && corepack prepare pnpm@9.9.0 --activate
RUN addgroup -S nodejs && adduser -S nestjs -G nodejs

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/
COPY packages/database/package.json ./packages/database/
COPY packages/shared/package.json ./packages/shared/

RUN pnpm install --frozen-lockfile --prod

COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

USER nestjs
EXPOSE 4000

# Migrations run at container start so a deploy never lands ahead of its schema.
CMD ["sh", "-c", "pnpm --filter @invergis/database exec prisma migrate deploy && node apps/api/dist/main.js"]
