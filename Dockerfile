# dataparity MCP server image (Streamable HTTP by default).
#
# Build for ARM64 (e.g. Kylin on Kunpeng/Phytium) from any host:
#   docker buildx build --platform linux/arm64 -t dataparity:0.3.4-arm64 --load .
#
# Every RUN step executes on the build host's native platform. Runtime
# dependencies are pure JavaScript (DuckDB is omitted as an optional
# dependency), so node_modules and dist are portable and simply copied into
# the target-platform runtime image. No QEMU emulation is needed during build.

ARG NODE_IMAGE=node:22-bookworm-slim
# Image for the build-host stages. Defaults to the runtime image; any Node 22
# image works here because its output is platform-independent JavaScript.
ARG BUILD_IMAGE=${NODE_IMAGE}

# ---- build: compile TypeScript (needs dev and optional deps for types) ----
FROM --platform=$BUILDPLATFORM ${BUILD_IMAGE} AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

# ---- deps: production dependencies only, without DuckDB ----
FROM --platform=$BUILDPLATFORM ${BUILD_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --omit=optional --ignore-scripts \
 && npm cache clean --force \
 && mkdir -p /out/data /out/config

# ---- runtime: target platform ----
FROM ${NODE_IMAGE}
ENV NODE_ENV=production \
    DATAPARITY_CONFIG=/config/config.json \
    DATAPARITY_HISTORY_PATH=/data/history.sqlite
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json README.md LICENSE ./
COPY --from=deps --chown=node:node /out/data /data
COPY --from=deps --chown=node:node /out/config /config
USER node
EXPOSE 3000
VOLUME ["/data"]
ENTRYPOINT ["node", "dist/interfaces/cli/index.js"]
CMD ["mcp", "--http", "--host", "0.0.0.0", "--port", "3000"]

