FROM node:22-alpine

WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/web/package.json apps/web/package.json

RUN pnpm install --frozen-lockfile

COPY apps/web/app apps/web/app
COPY apps/web/components apps/web/components
COPY apps/web/lib apps/web/lib
COPY apps/web/public apps/web/public
COPY apps/web/next-env.d.ts apps/web/next-env.d.ts
COPY apps/web/next.config.mjs apps/web/next.config.mjs
COPY apps/web/tsconfig.json apps/web/tsconfig.json

RUN pnpm --filter @ddudle/web build

EXPOSE 3000

CMD ["pnpm", "--filter", "@ddudle/web", "start", "--hostname", "0.0.0.0", "--port", "3000"]
