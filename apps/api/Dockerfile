FROM node:22-alpine

WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json apps/api/package.json

RUN pnpm install --frozen-lockfile

COPY apps/api/nest-cli.json apps/api/nest-cli.json
COPY apps/api/prisma apps/api/prisma
COPY apps/api/tsconfig.build.json apps/api/tsconfig.build.json
COPY apps/api/tsconfig.json apps/api/tsconfig.json
COPY apps/api/src apps/api/src

RUN cd apps/api && pnpm exec prisma generate && pnpm build

EXPOSE 3001

CMD ["sh", "-c", "cd apps/api && pnpm run db:migrate:deploy && pnpm run start:prod"]
