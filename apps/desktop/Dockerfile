# syntax=docker/dockerfile:1
# Capa de empaquetado para Electron (Linux). No ejecuta la app: solo genera artefactos.
# Windows/macOS se empaquetan en su propio sistema operativo (o CI), no aqui.

# --- Base ---
FROM node:22-bookworm AS base
WORKDIR /app
# Librerias que electron-builder necesita para firmar/empaquetar en Linux.
RUN apt-get update \
  && apt-get install -y --no-install-recommends git python3 make g++ libarchive-tools rpm \
  && rm -rf /var/lib/apt/lists/*

# --- Dependencies ---
FROM base AS dependencies
COPY package*.json ./
RUN npm ci --no-audit --no-fund

# --- Build (renderer + main) ---
FROM base AS build
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
RUN npm run build
CMD ["npm", "run", "dist:linux"]
