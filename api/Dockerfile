FROM oven/bun:1-alpine AS base

WORKDIR /usr/src/app

COPY package*.json bun.lock* ./

FROM base AS production

RUN bun install --frozen-lockfile --production

COPY ./dist ./dist

EXPOSE 3001

CMD ["bun", "src/main.ts"]

FROM base AS development

RUN bun install

COPY . .

EXPOSE 3001

CMD ["bun", "run", "start:dev"]
