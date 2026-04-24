FROM node:22-alpine

WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/frontend-pc/package.json apps/frontend-pc/package.json
COPY packages packages

RUN pnpm install --frozen-lockfile

COPY apps/frontend-pc/app apps/frontend-pc/app
COPY apps/frontend-pc/components apps/frontend-pc/components
COPY apps/frontend-pc/lib apps/frontend-pc/lib
COPY apps/frontend-pc/public apps/frontend-pc/public
COPY apps/frontend-pc/next-env.d.ts apps/frontend-pc/next-env.d.ts
COPY apps/frontend-pc/next.config.mjs apps/frontend-pc/next.config.mjs
COPY apps/frontend-pc/tsconfig.json apps/frontend-pc/tsconfig.json

RUN pnpm --filter @ddudle/frontend-pc build

EXPOSE 3000

CMD ["pnpm", "--filter", "@ddudle/frontend-pc", "start", "--hostname", "0.0.0.0", "--port", "3000"]
