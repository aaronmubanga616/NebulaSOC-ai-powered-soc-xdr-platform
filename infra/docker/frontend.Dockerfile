FROM node:22-alpine AS build

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1
ENV CI=true

RUN corepack enable

COPY package.json ./
COPY pnpm-lock.yaml* ./
COPY package-lock.json* ./
COPY next.config.* ./
COPY tsconfig.json ./
COPY postcss.config.* ./
COPY eslint.config.* ./

# Prefer npm when package-lock.json exists. This avoids pnpm Docker failures
# caused by pnpm's ignored/approval build-script policy for packages such as
# sharp and unrs-resolver.
RUN if [ -f package-lock.json ]; then \
      npm ci; \
    elif [ -f pnpm-lock.yaml ]; then \
      pnpm install --no-frozen-lockfile --config.ignore-scripts=false; \
    else \
      npm install; \
    fi

COPY app ./app
COPY src ./src
COPY public ./public
COPY next-env.d.ts* ./

ARG NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1
ARG NEXT_PUBLIC_WS_URL=ws://localhost:8080

ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_WS_URL=$NEXT_PUBLIC_WS_URL

RUN if [ -f package-lock.json ]; then \
      npm run build; \
    elif [ -f pnpm-lock.yaml ]; then \
      pnpm build; \
    else \
      npm run build; \
    fi

FROM node:22-alpine AS runtime

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

COPY --from=build /app/package.json ./package.json
COPY --from=build /app/package-lock.json* ./
COPY --from=build /app/pnpm-lock.yaml* ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/next.config.* ./

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=5 \
  CMD wget -qO- http://127.0.0.1:3000/login >/dev/null || exit 1

CMD ["sh", "-c", "if [ -f package-lock.json ]; then npm run start; elif [ -f pnpm-lock.yaml ]; then corepack enable && pnpm start; else npm run start; fi"]

