# syntax=docker/dockerfile:1
# Capa de desarrollo para Expo (Metro). Sin package.json la build falla a proposito:
# crear la app con `npx create-expo-app` antes de usar el profile `mobile`.

# --- Base ---
FROM node:22-alpine AS base
WORKDIR /app

# --- Dependencies ---
FROM base AS dependencies
COPY package*.json ./
RUN npm ci --no-audit --no-fund

# --- Development ---
FROM base AS development
ENV NODE_ENV=development
ENV EXPO_NO_TELEMETRY=1
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
EXPOSE 8081
CMD ["npx", "expo", "start", "--port", "8081"]
