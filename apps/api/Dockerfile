# NestJS API image. Builds the same way Render does (install, turbo build,
# root `pnpm start`), which keeps Prisma's generated client and workspace
# packages exactly where the runtime expects them.
FROM node:22-alpine
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@9.9.0 --activate

# Copy manifests first so Docker can cache the install layer.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps/api/package.json ./apps/api/
COPY packages/database/package.json ./packages/database/
COPY packages/shared/package.json ./packages/shared/

RUN pnpm install --frozen-lockfile --filter @invergis/api... --filter invergis-hrms

COPY packages ./packages
COPY apps/api ./apps/api

RUN pnpm turbo run build --filter=@invergis/api

ENV NODE_ENV=production
USER node
EXPOSE 4000

# Migrations run at container start so a deploy never lands ahead of its schema.
CMD ["pnpm", "start"]
