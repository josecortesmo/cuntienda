#!/bin/sh
# Instala/actualiza dependencias solo cuando cambia el lockfile y genera Prisma Client.
# Motivo: node_modules vive en un volumen Docker; el bind mount del codigo lo oculta
# al recrear el contenedor, y reinstalar en cada arranque es lento.
set -eu

APP_DIR="${APP_DIR:-/app}"
STAMP="${APP_DIR}/node_modules/.cuntienda-lock-hash"

cd "$APP_DIR"

generate_prisma() {
  if [ -f prisma/schema.prisma ]; then
    echo "[docker-ensure-deps] generando Prisma Client"
    npx prisma generate
  fi
}

if [ ! -f package.json ]; then
  echo "[docker-ensure-deps] sin package.json en ${APP_DIR}: nada que instalar"
  exit 0
fi

if [ -f package-lock.json ]; then
  current_hash=$(sha256sum package-lock.json | cut -d' ' -f1)
else
  current_hash="no-lockfile"
fi

if [ -d node_modules ] && [ -f "$STAMP" ] && [ "$(cat "$STAMP")" = "$current_hash" ]; then
  generate_prisma
  exit 0
fi

echo "[docker-ensure-deps] instalando dependencias en ${APP_DIR}"
if [ -f package-lock.json ]; then
  npm ci --no-audit --no-fund
else
  npm install --no-audit --no-fund
fi

mkdir -p node_modules
printf '%s' "$current_hash" > "$STAMP"

generate_prisma
