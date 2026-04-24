FROM node:22-alpine

WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/frontend-mobile/package.json apps/frontend-mobile/package.json
COPY packages packages

RUN pnpm install --frozen-lockfile

COPY apps/frontend-mobile/app apps/frontend-mobile/app
COPY apps/frontend-mobile/components apps/frontend-mobile/components
COPY apps/frontend-mobile/lib apps/frontend-mobile/lib
COPY apps/frontend-mobile/next-env.d.ts apps/frontend-mobile/next-env.d.ts
COPY apps/frontend-mobile/next.config.mjs apps/frontend-mobile/next.config.mjs
COPY apps/frontend-mobile/tsconfig.json apps/frontend-mobile/tsconfig.json

RUN pnpm --filter @ddudle/frontend-mobile build

EXPOSE 3000

CMD ["pnpm", "--filter", "@ddudle/frontend-mobile", "start", "--hostname", "0.0.0.0", "--port", "3000"]
