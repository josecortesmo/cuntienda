# syntax=docker/dockerfile:1
# Capas: base -> dependencies -> development | build -> production (nginx)

# --- Base ---
FROM node:22-alpine AS base
WORKDIR /app

# --- Dependencies ---
FROM base AS dependencies
COPY package*.json ./
RUN npm ci --no-audit --no-fund

# --- Development (Vite dev server con HMR) ---
FROM base AS development
ENV NODE_ENV=development
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
EXPOSE 5180
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5180"]

# --- Build ---
FROM dependencies AS build
COPY . .
RUN npm run build

# --- Production (estatico + proxy /api hacia el servicio api) ---
FROM nginx:alpine AS production
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY security-headers.conf /etc/nginx/snippets/security-headers.conf
EXPOSE 80
