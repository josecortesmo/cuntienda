# syntax=docker/dockerfile:1
# Capas: base -> dependencies -> development | build -> production
# El script scripts/docker-ensure-deps.sh se monta desde la raiz en docker-compose.yml
# (dev), por eso no forma parte del contexto de build.

# --- Base ---
FROM node:22-alpine AS base
WORKDIR /app

# --- Dependencies (cacheado por lockfile) ---
FROM base AS dependencies
COPY package*.json ./
RUN npm ci --no-audit --no-fund

# --- Development (bind mount del codigo; node_modules en volumen) ---
FROM base AS development
ENV NODE_ENV=development
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
EXPOSE 3000
CMD ["npm", "run", "start:dev"]

# --- Build ---
FROM base AS build
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
RUN npm run build

# --- Production ---
FROM node:22-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
