FROM node:24-bookworm-slim AS base

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends git openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && corepack enable

COPY package.json pnpm-lock.yaml ./

# The repo-level prepare hook configures local tooling but is not needed inside
# the container build, and it expects git metadata that may not exist there.
RUN node -e "const fs=require('fs'); const pkg=JSON.parse(fs.readFileSync('package.json','utf8')); if (pkg.scripts) delete pkg.scripts.prepare; fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')"

FROM base AS build

RUN pnpm install --frozen-lockfile

COPY . .

RUN pnpm exec prisma generate \
  && pnpm run build

FROM base AS prod-deps

RUN pnpm install --prod --frozen-lockfile

FROM node:24-bookworm-slim AS runtime

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=prod-deps /app/package.json ./package.json
COPY --from=build /app/build ./build
COPY --from=build /app/generated ./generated
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/prisma.config.ts ./prisma.config.ts
COPY --from=build /app/fly-start.sh ./fly-start.sh

RUN chmod +x ./fly-start.sh

ENV NODE_ENV=production

EXPOSE 3000

CMD ["./fly-start.sh"]
