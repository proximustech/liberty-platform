# Build with: docker build -t liberty-platform .
# Include a private plugin (src/plugins/_*) in the image by naming it:
#     docker build --build-arg PLUGINS=_liberty_flag -t liberty-platform .
# Create container with:
#    
# docker run \
# --name liberty-platform \
# -p 8000:8000 \
# -e 'APP_KEYS="some log string for cookies management"' \
# -e 'AUTHENTICATOR_USER_PASSWORD_PLUGIN_MONGO_URI=mongodb://admin:admin@127.0.0.1:27017/' \
# -e 'CASBIN_MONGO_URI=mongodb://admin:admin@127.0.0.1:27017/' \
# --rm --network=host liberty-platform

# ---- shared base -----------------------------------------------------------
FROM node:alpine AS base
WORKDIR /app

# ---- build stage -----------------------------------------------------------
FROM base AS build

# Optional space/comma separated list of private plugins to include, e.g.
# `--build-arg PLUGINS=_liberty_flag`. Empty means keep the default build.
ARG PLUGINS=""

# Toolchain for native modules: sqlite3 has no musl prebuild and compiles from
# source on Alpine.
#RUN apk add --no-cache python3 make g++

COPY package.json package-lock.json ./
RUN npm ci

COPY ./ /app/

# `npm run build` compiles the TypeScript and copies the non-TypeScript assets
# (EJS views, static files, language packs) into dist/, producing a complete
# build that `node dist/server.js` can run directly. The optional PLUGINS value
# is forwarded so private plugins are compiled and copied as well.
RUN npm run build ${PLUGINS}

# Drop devDependencies (ts-node, ts-node-dev, jest, ...) from the shipped deps.
RUN npm prune --omit=dev && npm cache clean --force

# ---- runtime stage ---------------------------------------------------------
FROM base AS runtime

# tini as PID 1 forwards SIGINT/SIGTERM to node and reaps zombies, so Ctrl+C
# stops the container cleanly instead of surfacing as a failed npm script.
RUN apk add --no-cache tini

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/dist ./dist

EXPOSE 8000
ENTRYPOINT ["/sbin/tini", "--"]
# Bootstrap the administrator role/user (idempotent) before starting the app.
CMD ["sh", "-c", "node dist/plugins/users_control/scripts/bootstrap.js && exec node dist/server.js"]
